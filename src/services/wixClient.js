import Cookies from "js-cookie";
import { createClient, OAuthStrategy,media } from "@wix/sdk";
import { productsV3 } from "@wix/stores";
import { currentCart } from "@wix/ecom";

const clientId = import.meta.env.VITE_WIX_CLIENT_ID;

export const wixClient = createClient({
  modules: {
  productsV3,
  currentCart,
},
  auth: OAuthStrategy({
    clientId,
    tokens: JSON.parse(
      Cookies.get("session") || '{"accessToken": {}, "refreshToken": {}}'
    ),
  }),
});