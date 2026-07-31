const { Module } = require('@nestjs/common');
const { DatabaseModule } = require('./database/database.module');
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
} = require('./services/app.services');
const {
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
} = require('./controllers/app.controllers');

@Module({
  imports: [DatabaseModule],
  controllers: [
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
  ],
  providers: [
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
  ],
})
class AppModule {}

module.exports = { AppModule };
