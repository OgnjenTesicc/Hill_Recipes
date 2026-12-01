import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-home-page',
  templateUrl: './home-page.html',
  styleUrl: './home-page.css',
})
export class HomePage {
  private router = inject(Router);

  search(query: string): void {
    const q = query.trim();
    this.router.navigate(['/search'], q ? { queryParams: { q } } : {});
  }
}
