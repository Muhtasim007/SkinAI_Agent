import assert from "node:assert/strict";
import mongoose from "mongoose";
import app from "../../apps/backend/src/index";
import { ensureDbConnected } from "../../apps/backend/src/db/ensure";
import { Cart } from "../../apps/backend/src/models/cart";
import { Conversation } from "../../apps/backend/src/models/conversation";
import { Message } from "../../apps/backend/src/models/message";
import { PendingAgentAction } from "../../apps/backend/src/models/pending-agent-action";
import { RecommendationGrounding } from "../../apps/backend/src/models/recommendation-grounding";
import { User } from "../../apps/backend/src/models/user";

type ChatResult = {
  conversationId: string;
  message: any;
};

async function main() {
  await ensureDbConnected();

  const email = `cart_multi_${Date.now()}@example.com`;
  const password = "HighlySecureP@ss99!";
  let userId = "";

  try {
    const registerRes = await app.fetch(new Request("http://localhost/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Cart Multi Smoke",
        email,
        password,
        agreeToPrivacyNotice: true,
      }),
    }));
    const registerJson = await registerRes.json();
    assert.equal(registerRes.status, 201, "test user registration succeeds");
    userId = registerJson.user.id;

    const loginRes = await app.fetch(new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }));
    const loginJson = await loginRes.json();
    const cookie = loginRes.headers.get("set-cookie")?.split(";")[0] ?? "";
    assert.equal(loginRes.status, 200, "test user login succeeds");
    assert.equal(loginJson.ok, true, "login returns ok");
    assert.ok(cookie, "login returns session cookie");

    const recommendation = await postChat(cookie, "Suggest a simple routine.");
    const recommendedProducts = uniqueProducts(
      recommendation.message.metadata?.recommendedProducts ??
        recommendation.message.metadata?.productEvidence ??
        [],
    );
    assert.ok(
      recommendedProducts.length > 1,
      `expected multiple recommended products, received ${recommendedProducts.length}`,
    );

    const genericAdd = await postChat(cookie, "add to cart", recommendation.conversationId);
    const genericConfirmations = cartConfirmations(genericAdd.message);
    assert.equal(
      genericConfirmations.length,
      recommendedProducts.length,
      "generic add to cart creates one confirmation per unique recommended product",
    );

    const cartBeforeApprove = await getCart(cookie);
    assert.equal(cartBeforeApprove.itemCount, 0, "generic add creates pending actions without mutating cart");

    const firstProductName = recommendedProducts[0].name ?? recommendedProducts[0].productName;
    assert.ok(firstProductName, "first recommended product has a safe display name");
    const specificAdd = await postChat(cookie, `add ${firstProductName} to cart`, recommendation.conversationId);
    assert.equal(
      cartConfirmations(specificAdd.message).length,
      1,
      "specific product add narrows to one confirmation",
    );

    const actionId = genericConfirmations[0].actionId;
    const approveRes = await app.fetch(new Request(`http://localhost/api/agent-actions/${actionId}/approve`, {
      method: "POST",
      headers: { Cookie: cookie },
    }));
    const approveJson = await approveRes.json();
    assert.equal(approveRes.status, 200, "approving one pending action succeeds");
    assert.equal(approveJson.cart.itemCount, 1, "approving one action updates cart by one item");

    if (genericConfirmations[1]?.actionId) {
      const declineActionId = genericConfirmations[1].actionId;
      const declineRes = await app.fetch(new Request(`http://localhost/api/agent-actions/${declineActionId}/decline`, {
        method: "POST",
        headers: { Cookie: cookie },
      }));
      assert.equal(declineRes.status, 200, "declining another pending action succeeds");
    }

    const productToRace = String(
      recommendedProducts[0].productId ??
        recommendedProducts[0].id ??
        recommendedProducts[0].slug,
    );
    const stagedRaceRes = await app.fetch(new Request("http://localhost/api/agent-actions/pending", {
      method: "POST",
      headers: { Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ actionType: "cart_add_item", productId: productToRace }),
    }));
    const stagedRaceJson = await stagedRaceRes.json();
    assert.equal(stagedRaceRes.status, 200, "race-test action stages successfully");

    const beforeConcurrentApprovals = await getCart(cookie);
    const concurrentApprovals = await Promise.all([
      app.fetch(new Request(
        `http://localhost/api/agent-actions/${stagedRaceJson.pendingAction.id}/approve`,
        { method: "POST", headers: { Cookie: cookie } },
      )),
      app.fetch(new Request(
        `http://localhost/api/agent-actions/${stagedRaceJson.pendingAction.id}/approve`,
        { method: "POST", headers: { Cookie: cookie } },
      )),
    ]);
    const afterConcurrentApprovals = await getCart(cookie);
    assert.ok(
      concurrentApprovals.some((response) => response.status === 200),
      "at least one concurrent approval succeeds",
    );
    assert.equal(
      afterConcurrentApprovals.itemCount,
      beforeConcurrentApprovals.itemCount + 1,
      "concurrent duplicate approvals apply exactly one cart addition",
    );

    const stagedQuoteRes = await app.fetch(new Request("http://localhost/api/agent-actions/pending", {
      method: "POST",
      headers: { Cookie: cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ actionType: "cart_add_item", productId: productToRace }),
    }));
    const stagedQuoteJson = await stagedQuoteRes.json();
    assert.equal(stagedQuoteRes.status, 200, "quote-test action stages successfully");
    const quoteActionId = stagedQuoteJson.pendingAction.id;
    const quoteAction = await PendingAgentAction.findById(quoteActionId);
    assert.ok(quoteAction?.payload?.priceSnapshot !== undefined, "staged action stores its quote");
    await PendingAgentAction.updateOne(
      { _id: quoteActionId },
      { $set: { "payload.priceSnapshot": quoteAction!.payload!.priceSnapshot + 1 } },
    );
    const beforeChangedQuoteApproval = await getCart(cookie);
    const changedQuoteApproval = await app.fetch(new Request(
      `http://localhost/api/agent-actions/${quoteActionId}/approve`,
      { method: "POST", headers: { Cookie: cookie } },
    ));
    const afterChangedQuoteApproval = await getCart(cookie);
    assert.equal(changedQuoteApproval.status, 400, "changed action quote is rejected");
    assert.equal(
      afterChangedQuoteApproval.itemCount,
      beforeChangedQuoteApproval.itemCount,
      "changed action quote does not mutate the cart",
    );

    const messages = await fetchConversation(cookie, recommendation.conversationId);
    const persistedAction = messages
      .flatMap((message: any) => Array.isArray(message.attachments) ? message.attachments : [])
      .find((attachment: any) => attachment?.type === "cart_confirmation" && attachment.actionId === actionId);
    assert.equal(persistedAction?.status, "executed", "approved card status persists after refetch");
    const persistedDeclinedAction = messages
      .flatMap((message: any) => Array.isArray(message.attachments) ? message.attachments : [])
      .find((attachment: any) => attachment?.type === "cart_confirmation" && attachment.actionId === genericConfirmations[1]?.actionId);
    if (genericConfirmations[1]?.actionId) {
      assert.equal(persistedDeclinedAction?.status, "declined", "declined card status persists after refetch");
    }

    console.log("cart add recommendations smoke passed", {
      recommendedProducts: recommendedProducts.length,
      genericConfirmations: genericConfirmations.length,
      specificConfirmations: cartConfirmations(specificAdd.message).length,
    });
  } finally {
    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      await Promise.allSettled([
        User.deleteOne({ _id: new mongoose.Types.ObjectId(userId) }),
        Conversation.deleteMany({ userId }),
        Message.deleteMany({ userId }),
        Cart.deleteMany({ userId }),
        PendingAgentAction.deleteMany({ userId }),
        RecommendationGrounding.deleteMany({ userId }),
      ]);
    }
    await mongoose.disconnect();
  }
}

async function postChat(cookie: string, message: string, conversationId?: string): Promise<ChatResult> {
  const formData = new FormData();
  formData.append("message", message);
  formData.append("clientRequestId", crypto.randomUUID());
  if (conversationId) formData.append("conversationId", conversationId);

  const res = await app.fetch(new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { Cookie: cookie },
    body: formData,
  }));
  const body = await res.text();
  assert.equal(res.status, 200, `chat request succeeds for "${message}"`);

  const parsed = parseFinalMessage(body);
  assert.ok(parsed.conversationId, "chat SSE includes conversationId");
  assert.ok(parsed.message?.id, "chat SSE includes final assistant message");
  return parsed;
}

function parseFinalMessage(body: string): ChatResult {
  let conversationId = "";
  let message: any = null;
  for (const line of body.split("\n")) {
    if (!line.startsWith("data: ")) continue;
    try {
      const parsed = JSON.parse(line.slice(6).trim());
      if (typeof parsed.conversationId === "string") {
        conversationId = parsed.conversationId;
      }
      if (parsed.type === "final" && parsed.message?.role === "assistant") {
        message = parsed.message;
        if (typeof parsed.conversationId === "string") {
          conversationId = parsed.conversationId;
        }
      }
    } catch {
      // Ignore progress chunks that are not JSON objects.
    }
  }
  return { conversationId, message };
}

function cartConfirmations(message: any) {
  return (Array.isArray(message?.attachments) ? message.attachments : [])
    .filter((attachment: any) => attachment?.type === "cart_confirmation");
}

function uniqueProducts(products: any[]) {
  const map = new Map<string, any>();
  for (const product of products) {
    const key = String(product.productId ?? product.id ?? product.slug ?? product.productName ?? product.name ?? "");
    if (!key) continue;
    map.set(key, product);
  }
  return Array.from(map.values());
}

async function getCart(cookie: string) {
  const res = await app.fetch(new Request("http://localhost/api/cart", {
    headers: { Cookie: cookie },
  }));
  const json = await res.json();
  assert.equal(res.status, 200, "cart fetch succeeds");
  return json.cart;
}

async function fetchConversation(cookie: string, conversationId: string) {
  const res = await app.fetch(new Request(`http://localhost/api/conversations/${conversationId}`, {
    headers: { Cookie: cookie },
  }));
  const json = await res.json();
  assert.equal(res.status, 200, "conversation refetch succeeds");
  return json.messages ?? [];
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
