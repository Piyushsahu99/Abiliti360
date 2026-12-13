import tailwindcss from "@tailwindcss/vite";
export default {
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/.sandbox/**",
        "**/*.sqlite*",
      ],
    },
  },
  plugins: [tailwindcss()],
};
