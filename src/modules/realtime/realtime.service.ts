import { Injectable } from '@nestjs/common';

@Injectable()
export class RealtimeService {
  getGreeting(message: string): string {
    return `hi${message ? `: ${message}` : ''}`;
  }
}
