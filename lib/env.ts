import "server-only";

export const env = {
  get ipinfoToken() {
    return process.env.IPINFO_TOKEN || null;
  },
};
