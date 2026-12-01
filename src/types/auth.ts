export interface GoogleUser {
  sub: string;
  name: string;
  email: string;
  picture?: string;
  emailVerified: boolean;
}
