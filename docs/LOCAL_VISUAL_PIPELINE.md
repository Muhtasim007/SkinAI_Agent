# Local Visual Pipeline - Evidential Deep Learning Scaffolding

This document describes the local visual pipeline microservice architecture and the evidential deep learning math.

---

## 1. Evidential Deep Learning (EDL) Formulation

Traditional classifiers use Softmax to output probability distributions, which can output high confidences even for out-of-distribution (OOD) images. In contrast, EDL replaces the Softmax layer with a Dirichlet distribution. 

The network outputs a non-negative evidence vector $e$:
$$\alpha_k = e_k + 1$$
where $\alpha_k$ is the Dirichlet parameter for class $k$.

* **Dirichlet Strength ($S$)**:
  $$S = \sum_{k=1}^K \alpha_k$$
* **Expected Class Probabilities ($p_k$)**:
  $$p_k = \frac{\alpha_k}{S}$$
* **Epistemic Uncertainty ($u$)**:
  $$u = \frac{K}{S}$$
  where $K$ represents the number of classes. When the model has zero evidence, $e_k = 0$, leading to $S = K$ and $u = 1.0$ (maximum uncertainty).

---

## 2. Model Weight Availability Failbacks
If local weights are missing:
1. The FastAPI visual service catches the exception and returns a `MODEL_WEIGHTS_MISSING` error response.
2. The Hono backend visual router catches this status. If the provider flag is set to `external`, it queries the external ngrok baseline APIs.
3. If both visual pipelines fail or are disabled, the system self-heals by returning `UNCERTAIN` mock values to keep the chat interface completely stable.
