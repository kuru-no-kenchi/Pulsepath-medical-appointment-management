import API from "@/lib/axios";
import {
  ForgotPasswordRequest,
  UserResponse,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
} from "@/types/user";

export const authService = {
  async register(data: RegisterRequest): Promise<void> {
    await API.post("/auth/register", data);
  },

  async login(data: LoginRequest): Promise<UserResponse> {
    const response = await API.post("/auth/login", data);
    return response.data;
  },

  async refresh(): Promise<UserResponse> {
    const response = await API.post<UserResponse>("/token/refresh");
    return response.data;
  },

  async requestPasswordReset(data: ForgotPasswordRequest): Promise<void> {
    await API.post("/auth/password-reset/request", data);
  },

  async resetPassword(data: ResetPasswordRequest): Promise<void> {
    await API.post("/auth/password-reset/complete", data);
  },

  async logout(): Promise<void> {
    await API.post("/auth/logout");
  },
};
