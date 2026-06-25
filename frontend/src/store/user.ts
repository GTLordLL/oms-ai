import { defineStore } from "pinia";
import { loginApi } from "@/api/login";
import type { LoginDTO } from "@/types/login";
import router from "@/router";

export const useUserStore = defineStore("user", {
  state: () => ({
    token: localStorage.getItem("token") || "",
    nickname:
      JSON.parse(localStorage.getItem("userInfo") || "{}").nickname || "",
    role: JSON.parse(localStorage.getItem("userInfo") || "{}").role || "",
  }),

  actions: {
    // 登录动作
    async login(loginForm: LoginDTO) {
      const res = await loginApi(loginForm);
      this.token = res.token;
      this.nickname = res.nickname;
      this.role = res.role;

      // 持久化
      localStorage.setItem("token", res.token);
      localStorage.setItem(
        "userInfo",
        JSON.stringify({
          nickname: res.nickname,
          role: res.role,
        }),
      );
    },

    // 退出登录
    logout() {
      this.token = "";
      this.nickname = "";
      this.role = "";
      localStorage.removeItem("token");
      localStorage.removeItem("userInfo");
      router.push("/login");
    },
  },
});
