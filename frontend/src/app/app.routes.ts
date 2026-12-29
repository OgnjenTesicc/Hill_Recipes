
import { Routes } from '@angular/router';
import { SharedTest } from './pages/shared-test/shared-test';
import { authGuard } from './core/guards/auth-guard';
import { adminGuard } from './core/guards/admin-guard';

export const routes: Routes = [
  {
    path: 'shared-test',
    component: SharedTest
  },
  {
    path: 'auth',
    loadChildren: () =>
      import('./features/auth/auth-module').then(m => m.AuthModule)
  },
  {
    path: 'home',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/home/home-module').then(m => m.HomeModule)
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/profile/profile-module').then(m => m.ProfileModule)
  },
  {
    path: 'recipes',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/recipes/recipes-module').then(m => m.RecipesModule)
  },
  {
    path: 'search',
    loadChildren: () =>
      import('./features/search/search-module').then(m => m.SearchModule)
  },
  {
    path: 'ingredients',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/ingredients/ingredients-module').then(m => m.IngredientsModule)
  },
  {
    path: 'shopping-lists',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/shopping-lists/shopping-lists-module').then(m => m.ShoppingListsModule)
  },
  {
    path: 'map',
    loadChildren: () =>
      import('./features/map/map-module').then(m => m.MapModule)
  },
  {
    path: 'notifications',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/notifications/notifications-module').then(m => m.NotificationsModule)
  },
  {
    path: 'reports',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/reports/reports-module').then(m => m.ReportsModule)
  },
  {
    path: 'category-proposals',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/category-proposals/category-proposals-module').then(m => m.CategoryProposalsModule)
  },
  {
    path: 'admin/reports',
    canActivate: [adminGuard],
    loadChildren: () =>
      import('./features/admin-reports/admin-reports-module').then(m => m.AdminReportsModule)
  },
  {
    path: 'admin/category-proposals',
    canActivate: [adminGuard],
    loadChildren: () =>
      import('./features/admin-category-proposals/admin-category-proposals-module').then(m => m.AdminCategoryProposalsModule)
  },
  {
    path: 'admin/users',
    canActivate: [adminGuard],
    loadChildren: () =>
      import('./features/admin-users/admin-users-module').then(m => m.AdminUsersModule)
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadChildren: () =>
      import('./features/admin/admin-module').then(m => m.AdminModule)
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full'
  },
  {
    path: '**',
    redirectTo: 'home'
  }
];
