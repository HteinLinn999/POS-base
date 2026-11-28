import 'dotenv/config'; // ⭐ အပေါ်ဆုံးမှာ ရှိရမည်

import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/http-exception.filter.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js'; 

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global Exception Filter
  app.useGlobalFilters(new AllExceptionsFilter());

  // 💡 Global Guards (Token စစ်ခြင်းနှင့် Role စစ်ခြင်းကို တစ်ပါတည်း တပ်ဆင်ခြင်း)
  const reflector = app.get(Reflector);
  app.useGlobalGuards(new JwtAuthGuard(reflector), new RolesGuard(reflector));

  // CORS Configuration  
  app.enableCors({
    origin: 'http://localhost:5173', // 👈 Single string ဖြင့် တိကျစွာ ပေးရန်
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  console.log(`🚀 Server is running on: http://localhost:${port}`);
}
bootstrap();
