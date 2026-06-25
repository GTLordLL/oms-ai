/**
 * 登录成功返回的数据模型 (对应后端的 LoginVO)
 */
export interface LoginVO {
  id: number;
  nickname: string;
  role: string;
  token: string;
  expiresIn: number | null;
}

/**
 * 登录请求提交的数据模型 (对应后端的 LoginDTO)
 */
export interface LoginDTO {
  username: string;
  password: string;
}
