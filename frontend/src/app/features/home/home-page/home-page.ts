import { Component, inject, OnInit, signal, WritableSignal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

import { HomeService } from '../../../core/services/home';
import { RecipeSummary } from '../../../shared/models/recipe-summary';

interface Section {
  loading: boolean;
  error: boolean;
  recipes: RecipeSummary[];
}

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

  ngOnInit(): void {
    this.load(this.homeService.getLatest(), this.latest);
    this.load(this.homeService.getPopular(), this.popular);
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
