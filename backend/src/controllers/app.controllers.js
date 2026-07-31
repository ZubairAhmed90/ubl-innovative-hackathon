const {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Headers,
  Inject,
} = require('@nestjs/common');
const {
  HealthService,
  AuthService,
  BanksService,
  CategoriesService,
  CardsService,
  OffersService,
  RedemptionsService,
  UsersService,
  NotificationsService,
  RadarService,
} = require('../services/app.services');

const DEFAULT_USER = 'user-zara';

function resolveUserId(headers) {
  const raw = headers['x-user-id'] || headers['X-User-Id'];
  const id = raw != null ? String(raw).trim() : '';
  return id || DEFAULT_USER;
}

@Controller('health')
class HealthController {
  constructor(@Inject(HealthService) healthService) {
    this.healthService = healthService;
  }

  @Get()
  check() {
    return this.healthService.check();
  }
}

@Controller('auth')
class AuthController {
  constructor(@Inject(AuthService) authService) {
    this.authService = authService;
  }

  @Post('otp/send')
  send(@Body() body) {
    // OTP disabled for prototype — kept for later
    return this.authService.sendOtp(body);
  }

  @Post('otp/verify')
  verify(@Body() body) {
    // OTP disabled — delegates to demo login
    return this.authService.verifyOtp(body);
  }

  @Post('demo-login')
  demoLogin(@Body() body) {
    return this.authService.demoLogin(body);
  }
}

@Controller('banks')
class BanksController {
  constructor(@Inject(BanksService) banksService) {
    this.banksService = banksService;
  }

  @Get()
  list() {
    return this.banksService.listBanks();
  }

  @Get(':bankId/card-products')
  products(@Param('bankId') bankId) {
    return this.banksService.listCardProducts(bankId);
  }

  @Get(':bankId')
  one(@Param('bankId') bankId) {
    return this.banksService.getBank(bankId);
  }
}

@Controller('categories')
class CategoriesController {
  constructor(@Inject(CategoriesService) categoriesService) {
    this.categoriesService = categoriesService;
  }

  @Get()
  list() {
    return this.categoriesService.listCategories();
  }

  @Get('dashboard')
  dashboard(@Headers() headers) {
    return this.categoriesService.listDashboard(resolveUserId(headers));
  }
}

@Controller('cards')
class CardsController {
  constructor(@Inject(CardsService) cardsService) {
    this.cardsService = cardsService;
  }

  @Get()
  list(@Headers() headers) {
    return this.cardsService.listUserCards(resolveUserId(headers));
  }

  @Post('upload')
  upload(@Headers() headers, @Body() body) {
    return this.cardsService.uploadCard(resolveUserId(headers), body);
  }

  @Delete(':cardId')
  remove(@Headers() headers, @Param('cardId') cardId) {
    return this.cardsService.removeCard(resolveUserId(headers), cardId);
  }
}

@Controller('offers')
class OffersController {
  constructor(@Inject(OffersService) offersService) {
    this.offersService = offersService;
  }

  @Get()
  list(@Query('categoryId') categoryId) {
    return this.offersService.listOffers(categoryId || null);
  }

  @Get('personalized')
  personalized(
    @Headers() headers,
    @Query('categoryId') categoryId,
    @Query('radiusMeters') radiusMeters
  ) {
    return this.offersService.getPersonalizedOffers(
      resolveUserId(headers),
      categoryId || null,
      radiusMeters || null
    );
  }

  @Get('nearby')
  nearby(
    @Headers() headers,
    @Query('radiusMeters') radiusMeters,
    @Query('categoryId') categoryId
  ) {
    return this.offersService.getNearbyOffers(
      resolveUserId(headers),
      radiusMeters,
      categoryId || null
    );
  }

  @Get(':offerId')
  one(@Headers() headers, @Param('offerId') offerId) {
    return this.offersService.getOfferById(offerId, resolveUserId(headers));
  }
}

@Controller('redemptions')
class RedemptionsController {
  constructor(@Inject(RedemptionsService) redemptionsService) {
    this.redemptionsService = redemptionsService;
  }

  @Get()
  list(@Headers() headers) {
    return this.redemptionsService.list(resolveUserId(headers));
  }

  @Post()
  redeem(@Headers() headers, @Body() body) {
    return this.redemptionsService.redeem(resolveUserId(headers), body);
  }
}

@Controller('savings')
class SavingsController {
  constructor(@Inject(RedemptionsService) redemptionsService) {
    this.redemptionsService = redemptionsService;
  }

  @Get('summary')
  summary(@Headers() headers) {
    return this.redemptionsService.summary(resolveUserId(headers));
  }
}

@Controller('users')
class UsersController {
  constructor(@Inject(UsersService) usersService) {
    this.usersService = usersService;
  }

  @Get('me')
  me(@Headers() headers) {
    return this.usersService.getProfile(resolveUserId(headers));
  }

  @Get('me/session')
  session(@Headers() headers) {
    return this.usersService.getSession(resolveUserId(headers));
  }

  @Patch('me')
  update(@Headers() headers, @Body() body) {
    return this.usersService.updateProfile(resolveUserId(headers), body);
  }

  @Post('me/location')
  location(@Headers() headers, @Body() body) {
    return this.usersService.updateLocation(resolveUserId(headers), body);
  }
}

@Controller('notifications')
class NotificationsController {
  constructor(@Inject(NotificationsService) notificationsService) {
    this.notificationsService = notificationsService;
  }

  @Get()
  list(@Headers() headers) {
    return this.notificationsService.list(resolveUserId(headers));
  }

  @Post('read-all')
  readAll(@Headers() headers) {
    return this.notificationsService.markAllRead(resolveUserId(headers));
  }

  @Post(':id/read')
  readOne(@Headers() headers, @Param('id') id) {
    return this.notificationsService.markRead(resolveUserId(headers), id);
  }

  @Post()
  create(@Headers() headers, @Body() body) {
    return this.notificationsService.create(resolveUserId(headers), body);
  }
}

@Controller('radar')
class RadarController {
  constructor(@Inject(RadarService) radarService) {
    this.radarService = radarService;
  }

  @Get()
  radar(
    @Headers() headers,
    @Query('radiusMeters') radiusMeters,
    @Query('lat') lat,
    @Query('lng') lng
  ) {
    return this.radarService.getRadar(
      resolveUserId(headers),
      radiusMeters || null,
      lat,
      lng
    );
  }

  @Get('scan')
  scan(
    @Headers() headers,
    @Query('radiusMeters') radiusMeters,
    @Query('lat') lat,
    @Query('lng') lng
  ) {
    return this.radarService.getRadar(
      resolveUserId(headers),
      radiusMeters || null,
      lat,
      lng
    );
  }
}

module.exports = {
  HealthController,
  AuthController,
  BanksController,
  CategoriesController,
  CardsController,
  OffersController,
  RedemptionsController,
  SavingsController,
  UsersController,
  NotificationsController,
  RadarController,
};
