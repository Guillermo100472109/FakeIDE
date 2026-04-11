import { Router } from "express";
import { getStateSnapshot } from "../store/state.js";

const router = Router();

router.get("/", (_request, response) => {
  response.json({
    ok: true,
    state: getStateSnapshot(),
  });
});

export default router;
