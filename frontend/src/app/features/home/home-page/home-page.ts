import { Component, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

import { HomeService } from '../../../core/services/home';
import { PreparableRecipe, RecipeSummary } from '../../../shared/models/recipe-summary';

interface Section {
  loading: boolean;
  error: boolean;
  recipes: RecipeSummary[];
}

interface PreparableSection {
  loading: boolean;
  error: boolean;
  pantryEmpty: boolean;
  recipes: PreparableRecipe[];
}

const IMAGE_COLORS = ['#F3DDC3', '#EBDDCB', '#F6D9C7', '#E6EDD6'];

const loadingSection = (): Section => ({ loading: true, error: false, recipes: [] });

@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-home-page',
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
})
export class HomePage implements OnInit {
  private router = inject(Router);
  private homeService = inject(HomeService);

  readonly latest = signal<Section>(loadingSection());
  readonly popular = signal<Section>(loadingSection());
  readonly preparable = signal<PreparableSection>({
    loading: true,
    error: false,
    pantryEmpty: false,
    recipes: [],
  });

  ngOnInit(): void {
    this.load(this.homeService.getLatest(), this.latest);
    this.load(this.homeService.getPopular(), this.popular);

    this.homeService.getPreparable().subscribe({
      next: result =>
        this.preparable.set({
          loading: false,
          error: false,
          pantryEmpty: result.pantryEmpty,
          recipes: result.recipes,
        }),
      error: () =>
        this.preparable.set({ loading: false, error: true, pantryEmpty: false, recipes: [] }),
    });
  }

  imageColor(id: number): string {
    return IMAGE_COLORS[id % IMAGE_COLORS.length];
  }

  statusText(missing: number): string {
    if (missing === 0) {
      return 'Imate sve namirnice';
    }
    if (missing === 1) {
      return 'Nedostaje 1 namirnica';
    }
    return missing < 5 ? `Nedostaju ${missing} namirnice` : `Nedostaje ${missing} namirnica`;
  }

  search(query: string): void {
    const q = query.trim();
    this.router.navigate(['/search'], q ? { queryParams: { q } } : {});
  }

  private load(request: Observable<RecipeSummary[]>, target: WritableSignal<Section>): void {
    request.subscribe({
      next: recipes => target.set({ loading: false, error: false, recipes }),
      error: () => target.set({ loading: false, error: true, recipes: [] }),
    });
  }
}
