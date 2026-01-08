import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { baseSepolia, base } from "wagmi/chains";

export const config = getDefaultConfig({
  appName: "Crypto Club",
  projectId: process.env.NEXT_PUBLIC_WC_PROJECT_ID!,
  chains: [
    baseSepolia, // build + test
    base,        // later
  ],
  ssr: true,
});
