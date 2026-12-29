import { Component } from '@angular/core';

interface AdminLink {
  path: string;
  title: string;
  description: string;
}

@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-admin-home',
  templateUrl: './admin-home.html',
  styleUrl: './admin-home.css',
})
export class AdminHome {
  readonly links: AdminLink[] = [
    { path: 'recipe-types', title: 'Tipovi recepata', description: 'Tipovi obroka, jela i ishrane.' },
    { path: 'ingredient-categories', title: 'Kategorije namirnica', description: 'Grupe u koje se razvrstavaju namirnice.' },
    { path: 'allergens', title: 'Alergeni', description: 'Lista alergena i njihovi opisi.' },
    { path: 'ingredients', title: 'Namirnice', description: 'Sve namirnice sa kategorijom, jedinicom i alergenima.' },
    { path: 'reports', title: 'Prijave sadržaja', description: 'Aktivne i obrađene prijave korisnika.' },
    { path: 'category-proposals', title: 'Predlozi kategorija', description: 'Predlozi novih kategorija namirnica koje šalju korisnici.' },
    { path: 'users', title: 'Korisnici', description: 'Pregled korisnika i dodela administratorske uloge.' },
  ];
}
