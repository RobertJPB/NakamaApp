export interface IAuthService {
  deleteUser(userId: string): Promise<void>
}
