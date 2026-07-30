const { Module } = require('@nestjs/common');
const { DatabaseModule } = require('./database/database.module');
const {
  BanksService,
  CategoriesService,
  CardsService,
  OffersService,
  UsersService,
} = require('./services/app.services');
const {
  BanksController,
  CategoriesController,
  CardsController,
  OffersController,
  UsersController,
} = require('./controllers/app.controllers');

@Module({
  imports: [DatabaseModule],
  controllers: [
    BanksController,
    CategoriesController,
    CardsController,
    OffersController,
    UsersController,
  ],
  providers: [
    BanksService,
    CategoriesService,
    CardsService,
    OffersService,
    UsersService,
  ],
})
class AppModule {}

module.exports = { AppModule };
