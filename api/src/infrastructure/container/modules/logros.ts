import { logroRepo } from '../repositories'
import { LogrosUseCases } from '../../../application/usecases/logros/LogrosUseCases'
import { EvaluadorLogrosService } from '../../../application/services/EvaluadorLogrosService'
import { SocketServer } from '../../websocket/SocketServer'

export const logrosUseCases = new LogrosUseCases(logroRepo)

export const evaluadorLogros = new EvaluadorLogrosService(
  logrosUseCases,
  (userId, event, data) => SocketServer.emitToUserSafe(userId, event, data)
)

export const logrosModule = {
  logrosUseCases,
  evaluadorLogros,
}
