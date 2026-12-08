import { Injectable } from '@angular/core';
import { jwtDecode } from 'jwt-decode';
import { AuthTokens } from '../../dto/response/Auth/AuthTokens';
import { AuthState } from '../../dto/response/Auth/AuthState';
import { AuthResponse } from '../../dto/response/Auth/AuthResponse';

export interface JwtPayload {
  sub?: string;
  roles?: string[];
  userId?: string;
  exp?: number;
  [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class AuthMapper {

  mapToTokens(response: AuthResponse): AuthTokens {
    return {
      accessToken: response.access_token,
      refreshToken: response.refresh_token,
      accessTokenExpiresAt: Number(response.expire_access_token),
      refreshTokenExpiresAt: Number(response.expire_refresh_token)
    };
  }

  mapToState(tokens: AuthTokens): AuthState {
    const payload = this.decodeToken(tokens.accessToken);
    return {
      isAuthenticated: !!tokens.accessToken,
      tokens,
      username: payload?.sub ?? null,
      roles: payload?.roles ?? [],
      permissions: []
    };
  }

  getInitialState(): AuthState {
    return {
      isAuthenticated: false,
      tokens: null,
      username: null,
      roles: [],
      permissions: []
    };
  }

  decodeToken(token: string): JwtPayload | null {
    try {
      return jwtDecode<JwtPayload>(token);
    } catch {
      return null;
    }
  }
}
