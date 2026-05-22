const { Router } = require("express");
const User = require("../models/User");

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const users = await User.find({}, "name email").sort("name");
    res.json(users);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
