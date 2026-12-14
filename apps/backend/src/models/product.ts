import { Schema, model, InferSchemaType, Types } from "mongoose";
import { DiscountType } from "../enums/discount";

const schema = new Schema(
  {
    releaseFence: { type: Number, select: false },
    hasVariants: {
      type: Boolean,
      default: false,
    },
    category: {
      type: Types.ObjectId,
      ref: "Category",
      required: true,
    },
    subcategory: {
      type: Types.ObjectId,
      ref: "Category",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    buyingPrice: {
      type: Number,
      min: 0,
      required: function (this: { hasVariants: boolean }) {
        return !this.hasVariants;
      },
    },
    sellingPrice: {
      type: Number,
      min: 0,
      required: function (this: { hasVariants: boolean }) {
        return !this.hasVariants;
      },
    },
    discountType: {
      type: String,
      enum: DiscountType,
      default: DiscountType.PERCENTAGE,
    },
    discountValue: { type: Number, min: 0, default: 0 },
    stock: {
      type: Number,
      min: 0,
      default: 0,
      required: function (this: { hasVariants: boolean }) {
        return !this.hasVariants;
      },
    },
    tags: { type: [String], default: [] },
    concerns: { type: [String], default: [] },
    avoidFor: { type: [String], default: [] },
    ingredients: { type: [String], default: [] },
    productCategory: {
      type: String,
      enum: [
        "cleanser",
        "moisturizer",
        "sunscreen",
        "toner",
        "serum",
        "essence",
        "mask",
        "exfoliant",
        "spot_support",
        "barrier_cream",
        "gel",
        "lotion",
        "balm",
        "face_wash",
        "hydrating_mist",
        "treatment",
        "other",
      ],
      default: "other",
      index: true,
    },
    safetyProfile: {
      type: String,
      enum: [
        "gentle_support",
        "basic_support",
        "moderate_acne_support",
        "active_caution",
        "avoid_uncertain",
        "avoid_high_risk",
        "active",
        "unknown",
      ],
      default: "unknown",
      index: true,
    },
    skinTypes: { type: [String], default: [] },
    isActiveTreatment: { type: Boolean, default: false, index: true },
    avoidWhenTriage: { type: [String], default: [] },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewCount: { type: Number, min: 0, default: 0 },
    isSyntheticDemo: { type: Boolean, default: false, index: true },
    claims: { type: [String], default: [] },
    status: {
      type: Boolean,
      default: true,
    },
    faqs: [
      {
        question: {
          type: String,
          required: true,
          trim: true,
        },
        answer: {
          type: String,
          required: true,
          trim: true,
        },
      },
    ],
  },
  { timestamps: true },
);

schema.index({ concerns: 1 });
schema.index({ skinTypes: 1 });
schema.index({ productCategory: 1, safetyProfile: 1 });

export const Product = model("Product", schema);
export type Product = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
  totalStock: number;
};
