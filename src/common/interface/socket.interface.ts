import type { HydratedDocument } from 'mongoose';
import type { JwtPayload } from 'jsonwebtoken';
import type { Socket } from 'socket.io';
import type { IUser } from './user.interface.js';

export interface IAuthSocket extends Socket {
  user?: HydratedDocument<IUser>;
  decoded?: JwtPayload;
}
