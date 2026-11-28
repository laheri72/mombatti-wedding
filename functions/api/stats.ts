import { callGas, type Env } from "../_lib/gas";

export const onRequestGet: PagesFunction<Env> = ({ env }) =>
  callGas(env, { action: "stats" }, undefined, "public, s-maxage=20");
