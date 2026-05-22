const { Schema, model } = require("mongoose");

const permissionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: {
      type: String,
      enum: ["viewer", "editor", "commenter"],
      required: true,
    },
  },
  { _id: false }
);

const listSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    permissions: { type: [permissionSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = model("List", listSchema);
