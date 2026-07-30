const {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  Headers,
  Inject,
} = require('@nestjs/common');
const {
  BanksService,
  CategoriesService,
  CardsService,
  OffersService,
  UsersService,
} = require('../services/app.services');

const DEFAULT_USER = 'user-zara';

function resolveUserId(headers) {
  return headers['x-user-id'] || DEFAULT_USER;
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

  @Get('personalized')
  personalized(@Headers() headers, @Query('categoryId') categoryId) {
    return this.offersService.getPersonalizedOffers(
      resolveUserId(headers),
      categoryId || null
    );
  }

  @Get(':offerId')
  one(@Headers() headers, @Param('offerId') offerId) {
    return this.offersService.getOfferById(offerId, resolveUserId(headers));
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

  @Post('me/location')
  location(@Headers() headers, @Body() body) {
    return this.usersService.updateLocation(resolveUserId(headers), body);
  }
}

module.exports = {
  BanksController,
  CategoriesController,
  CardsController,
  OffersController,
  UsersController,
};
