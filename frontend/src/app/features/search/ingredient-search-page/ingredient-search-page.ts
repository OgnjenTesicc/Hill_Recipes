import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';

// Search by manually chosen ingredients. The chosen ids are kept in the address
// (?ingredients=3,8), so the browser back button and a page refresh keep them.
@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-ingredient-search-page',
  templateUrl: './ingredient-search-page.html',
  styleUrl: './ingredient-search-page.css',
})
export class IngredientSearchPage {
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly selectedIds = toSignal(
    this.route.queryParamMap.pipe(map(params => this.parseIds(params.get('ingredients')))),
    { initialValue: [] as number[] },
  );

  onSelectionChange(ids: number[]): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParamsHandling: 'merge',
      queryParams: { ingredients: ids.length > 0 ? ids.join(',') : null },
      // Every added ingredient would otherwise be a separate step of the back button.
      replaceUrl: true,
    });
  }

  // Anything in the address that is not an id is ignored.
  private parseIds(text: string | null): number[] {
    const ids = (text ?? '').split(',').filter(part => /^\d{1,15}$/.test(part));
    return [...new Set(ids.map(Number))];
  }
}
