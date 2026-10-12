import { logroRepo } from '../repositories'
import { LogrosUseCases } from '../../../application/usecases/logros/LogrosUseCases'
import { EvaluadorLogrosService } from '../../../application/services/EvaluadorLogrosService'
import { SocketServer } from '../../websocket/SocketServer'

export const logrosUseCases = new LogrosUseCases(logroRepo)

export const evaluadorLogros = new EvaluadorLogrosService(
  logrosUseCases,
  () => SocketServer.getInstance()?.getIO()
)

export const logrosModule = {
  logrosUseCases,
  evaluadorLogros,
}
