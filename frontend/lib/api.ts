const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Custom error class để preserve thêm thông tin từ API (code, email)
export class ApiError extends Error {
  code?: string;
  email?: string;
  statusCode?: number;

  constructor(message: string, code?: string, email?: string, statusCode?: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.email = email;
    this.statusCode = statusCode;
  }
}

// class-validator đôi khi trả message là mảng string — flatten thành 1 câu
function extractMessage(data: unknown): string {
  if (!data || typeof data !== "object") return "Không kết nối được máy chủ";

  const raw = (data as Record<string, unknown>).message;
  if (Array.isArray(raw)) return (raw[0] as string) ?? "Yêu cầu không hợp lệ";
  if (typeof raw === "string" && raw.length > 0) return raw;

  return "Đã xảy ra lỗi, vui lòng thử lại";
}

async function tryRefreshToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;

  const refreshToken = localStorage.getItem("refreshToken");
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) return null;

    const data = await res.json();
    localStorage.setItem("accessToken", data.accessToken);
    if (data.refreshToken) localStorage.setItem("refreshToken", data.refreshToken);
    return data.accessToken as string;
  } catch {
    return null;
  }
}

function clearAuthAndRedirect() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
  window.location.href = "/login";
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;

  const isFormData = options.body instanceof FormData;

  const buildHeaders = (tkn: string | null) => ({
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(tkn ? { Authorization: `Bearer ${tkn}` } : {}),
    ...options.headers,
  });

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: buildHeaders(token),
    });
  } catch {
    throw new ApiError("Không kết nối được máy chủ. Vui lòng kiểm tra kết nối mạng.");
  }

  // Access token hết hạn → thử refresh rồi retry 1 lần
  // Chỉ skip nếu: đang gọi /auth/refresh (tránh vòng lặp vô tận)
  //              hoặc không có token (401 = sai credentials, không phải hết hạn)
  if (res.status === 401 && path !== "/auth/refresh" && token !== null) {
    const newToken = await tryRefreshToken();
    if (newToken) {
      window.dispatchEvent(new Event("tokenRefreshed"));
      try {
        res = await fetch(`${API_URL}${path}`, {
          ...options,
          headers: buildHeaders(newToken),
        });
      } catch {
        throw new ApiError("Không kết nối được máy chủ. Vui lòng kiểm tra kết nối mạng.");
      }
    } else {
      clearAuthAndRedirect();
      throw new ApiError("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.", undefined, undefined, 401);
    }
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      extractMessage(data),
      (data as Record<string, unknown>)?.code as string | undefined,
      (data as Record<string, unknown>)?.email as string | undefined,
      res.status,
    );
  }

  return data as T;
}
