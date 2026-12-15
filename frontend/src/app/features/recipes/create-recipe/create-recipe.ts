
import {
  Component,
  DestroyRef,
  computed,
  inject,
  signal
} from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { RecipeService } from '../../../core/services/recipe';

import {
  AvailableRecipeIngredient,
  CreateRecipeRequest,
  RecipeAllergen,
  RecipeType
} from '../../../shared/models/recipe';

interface SelectedIngredient {
  ingredient: AvailableRecipeIngredient;
  quantity: number | null;
}

interface SelectedImage {
  file: File;
  previewUrl: string;
}

@Component({
  // eslint-disable-next-line @angular-eslint/prefer-standalone
  standalone: false,
  selector: 'app-create-recipe',
  templateUrl: './create-recipe.html',
  styleUrl: './create-recipe.css',
})
export class CreateRecipe {

  private recipeService = inject(RecipeService);
  private formBuilder = inject(FormBuilder);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  private readonly maxFileSize = 5 * 1024 * 1024;
  private readonly allowedTypes = ['image/jpeg', 'image/png'];

  readonly maxAdditionalImages = 10;
  private readonly maxVideoSize = 50 * 1024 * 1024;

  readonly mealTypes = signal<RecipeType[]>([]);
  readonly dishTypes = signal<RecipeType[]>([]);
  readonly dietTypes = signal<RecipeType[]>([]);

  readonly availableIngredients =
    signal<AvailableRecipeIngredient[]>([]);

  readonly selectedIngredients =
    signal<SelectedIngredient[]>([]);

  readonly ingredientSearch = signal('');
  readonly ingredientLoading = signal(true);
  readonly ingredientLoadError = signal('');

  readonly filteredIngredients = computed(() => {

    const query = this.ingredientSearch()
      .trim()
      .toLowerCase();

    const selectedIds = new Set(
      this.selectedIngredients().map(
        item => item.ingredient.id
      )
    );

    return this.availableIngredients().filter(ingredient =>

      !selectedIds.has(ingredient.id) &&

      (
        ingredient.name.toLowerCase().includes(query) ||
        ingredient.categoryName.toLowerCase().includes(query)
      )
    );
  });

  readonly selectedAllergens = computed(() => {

    const allergens = new Map<number, RecipeAllergen>();

    for (const item of this.selectedIngredients()) {

      for (const allergen of item.ingredient.allergens) {
        allergens.set(allergen.id, allergen);
      }
    }

    return Array.from(allergens.values())
      .sort((first, second) =>
        first.name.localeCompare(second.name, 'sr-Latn')
      );
  });

  readonly ingredientsValid = computed(() =>

    this.selectedIngredients().every(item =>
      this.isQuantityValid(item.quantity)
    )
  );

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly imageError = signal('');
  readonly imageUrl = signal<string | null>(null);
  readonly dragging = signal(false);
  readonly selectedFileName = signal('');

  readonly additionalImages = signal<SelectedImage[]>([]);
  readonly additionalImagesError = signal('');
  readonly additionalImagesDragging = signal(false);

  readonly selectedVideo = signal<File | null>(null);
  readonly videoPreviewUrl = signal<string | null>(null);
  readonly videoError = signal('');
  readonly videoDragging = signal(false);

  readonly videoMode = signal<'none' | 'file' | 'link'>('none');

  readonly form = this.formBuilder.group({
    name: this.formBuilder.nonNullable.control('', [
      Validators.required,
      Validators.pattern(/\S/),
      Validators.maxLength(255)
    ]),

    mealTypeId: this.formBuilder.control<number | null>(
      null, Validators.required
    ),

    dishTypeId: this.formBuilder.control<number | null>(
      null, Validators.required
    ),

    dietTypeId: this.formBuilder.control<number | null>(
      null, Validators.required
    ),

    servings: this.formBuilder.nonNullable.control(1, [
      Validators.required,
      Validators.min(1),
      Validators.max(2147483647),
      Validators.pattern(/^\d+$/)
    ]),

    preparationTime: this.formBuilder.nonNullable.control(30, [
      Validators.required,
      Validators.min(1),
      Validators.max(2147483647),
      Validators.pattern(/^\d+$/)
    ]),

    image: this.formBuilder.control<File | null>(
      null, Validators.required
    )
  });

  readonly mediaForm = this.formBuilder.group({

    originCountry: this.formBuilder.nonNullable.control(
      '', Validators.maxLength(255)
    ),

    originRegion: this.formBuilder.nonNullable.control(
      '', Validators.maxLength(255)
    ),

    originCity: this.formBuilder.nonNullable.control(
      '', Validators.maxLength(255)
    ),

    story: this.formBuilder.nonNullable.control(
      '', Validators.maxLength(10000)
    ),

    videoUrl: this.formBuilder.nonNullable.control(
      '', Validators.maxLength(2048)
    )
  });

  constructor() {

    this.destroyRef.onDestroy(() => {

      this.clearImagePreview();
      this.clearAdditionalImagePreviews();
      this.clearVideoPreview();
    });

    this.loadRecipeTypes();
    this.loadIngredients();
  }

  private loadRecipeTypes(): void {

    forkJoin({
      meals: this.recipeService.getRecipeTypes('MEAL'),
      dishes: this.recipeService.getRecipeTypes('DISH'),
      diets: this.recipeService.getRecipeTypes('DIET')
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: result => {

          this.mealTypes.set(result.meals);
          this.dishTypes.set(result.dishes);
          this.dietTypes.set(result.diets);

          this.loading.set(false);
        },
        error: () => {

          this.error.set(
            'Došlo je do greške pri učitavanju tipova recepta.'
          );

          this.loading.set(false);
        }
      });
  }

  loadIngredients(): void {

    this.ingredientLoading.set(true);
    this.ingredientLoadError.set('');

    this.recipeService.getAvailableIngredients()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ingredients => {

          this.availableIngredients.set(ingredients);
          this.ingredientLoading.set(false);
        },
        error: () => {

          this.ingredientLoadError.set(
            'Došlo je do greške pri učitavanju namirnica.'
          );

          this.ingredientLoading.set(false);
        }
      });
  }

  onIngredientSearch(event: Event): void {

    const input = event.target as HTMLInputElement;

    this.ingredientSearch.set(input.value);
  }

  addIngredient(ingredient: AvailableRecipeIngredient): void {

    if (this.saving()) {
      return;
    }

    const alreadySelected = this.selectedIngredients()
      .some(item => item.ingredient.id === ingredient.id);

    if (alreadySelected) {
      return;
    }

    this.selectedIngredients.update(items => [
      ...items,
      {
        ingredient,
        quantity: null
      }
    ]);

    this.ingredientSearch.set('');
  }

  removeIngredient(ingredientId: number): void {

    if (this.saving()) {
      return;
    }

    this.selectedIngredients.update(items =>

      items.filter(
        item => item.ingredient.id !== ingredientId
      )
    );
  }

  updateIngredientQuantity(
    ingredientId: number,
    event: Event
  ): void {

    if (this.saving()) {
      return;
    }

    const input = event.target as HTMLInputElement;

    const quantity = input.validity.badInput
      ? NaN
      : input.value.trim() === ''
        ? null
        : input.valueAsNumber;

    this.selectedIngredients.update(items =>

      items.map(item =>
        item.ingredient.id === ingredientId
          ? { ...item, quantity }
          : item
      )
    );
  }

  isQuantityValid(quantity: number | null): boolean {

    if (quantity === null) {
      return true;
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      return false;
    }

    return /^\d{1,9}(\.\d{1,3})?$/.test(
      String(quantity)
    );
  }

  onFileSelected(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (file) {
      this.selectImage(file);
    }

    input.value = '';
  }

  onDragOver(event: DragEvent): void {

    event.preventDefault();

    if (!this.saving()) {
      this.dragging.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {

    event.preventDefault();
    this.dragging.set(false);
  }

  onDrop(event: DragEvent): void {

    event.preventDefault();
    this.dragging.set(false);

    const file = event.dataTransfer?.files[0];

    if (file && !this.saving()) {
      this.selectImage(file);
    }
  }

  private selectImage(file: File): void {

    if (this.saving()) {
      return;
    }

    this.removeImage();

    if (file.size === 0) {
      this.imageError.set('Izabrani fajl je prazan.');
      return;
    }

    if (!this.allowedTypes.includes(file.type)) {
      this.imageError.set('Dozvoljeni formati su JPG i PNG.');
      return;
    }

    if (file.size > this.maxFileSize) {
      this.imageError.set('Slika ne sme biti veća od 5 MB.');
      return;
    }

    this.form.controls.image.setValue(file);
    this.selectedFileName.set(file.name);
    this.imageUrl.set(URL.createObjectURL(file));
  }

  removeImage(): void {

    this.clearImagePreview();
    this.form.controls.image.setValue(null);
    this.form.controls.image.markAsTouched();
    this.selectedFileName.set('');
    this.imageError.set('');
  }

  private clearImagePreview(): void {

    const url = this.imageUrl();

    if (url) {
      URL.revokeObjectURL(url);
    }

    this.imageUrl.set(null);
  }

  onAdditionalImagesSelected(event: Event): void {

    const input = event.target as HTMLInputElement;

    const files = Array.from(input.files ?? []);

    this.addAdditionalImages(files);

    input.value = '';
  }

  onAdditionalImagesDragOver(event: DragEvent): void {

    event.preventDefault();

    if (!this.saving()) {
      this.additionalImagesDragging.set(true);
    }
  }

  onAdditionalImagesDragLeave(event: DragEvent): void {

    event.preventDefault();

    this.additionalImagesDragging.set(false);
  }

  onAdditionalImagesDrop(event: DragEvent): void {

    event.preventDefault();

    this.additionalImagesDragging.set(false);

    const files = Array.from(
      event.dataTransfer?.files ?? []
    );

    this.addAdditionalImages(files);
  }

  private addAdditionalImages(files: File[]): void {

    if (this.saving() || files.length === 0) {
      return;
    }

    this.additionalImagesError.set('');

    if (
      this.additionalImages().length + files.length >
      this.maxAdditionalImages
    ) {

      this.additionalImagesError.set(
        'Možeš dodati najviše 10 dodatnih fotografija.'
      );

      return;
    }

    for (const file of files) {

      if (file.size === 0) {

        this.additionalImagesError.set(
          `Fotografija "${file.name}" je prazna.`
        );

        return;
      }

      if (!this.allowedTypes.includes(file.type)) {

        this.additionalImagesError.set(
          `Fotografija "${file.name}" mora biti u JPG ili PNG formatu.`
        );

        return;
      }

      if (file.size > this.maxFileSize) {

        this.additionalImagesError.set(
          `Fotografija "${file.name}" ne sme biti veća od 5 MB.`
        );

        return;
      }
    }

    const selectedImages = files.map(file => ({
      file,
      previewUrl: URL.createObjectURL(file)
    }));

    this.additionalImages.update(images => [
      ...images,
      ...selectedImages
    ]);
  }

  removeAdditionalImage(index: number): void {

    if (this.saving()) {
      return;
    }

    const image = this.additionalImages()[index];

    if (!image) {
      return;
    }

    URL.revokeObjectURL(image.previewUrl);

    this.additionalImages.update(images =>
      images.filter((_, imageIndex) => imageIndex !== index)
    );

    this.additionalImagesError.set('');
  }

  dismissAdditionalImagesError(): void {

    this.additionalImagesError.set('');
  }

  private clearAdditionalImagePreviews(): void {

    for (const image of this.additionalImages()) {

      URL.revokeObjectURL(image.previewUrl);
    }

    this.additionalImages.set([]);
  }

  setVideoMode(mode: 'none' | 'file' | 'link'): void {

    if (this.saving() || this.videoMode() === mode) {
      return;
    }

    this.removeVideo();

    this.mediaForm.controls.videoUrl.reset('');

    this.videoMode.set(mode);
  }

  onVideoSelected(event: Event): void {

    const input = event.target as HTMLInputElement;

    const file = input.files?.[0];

    if (file) {
      this.selectVideo(file);
    }

    input.value = '';
  }

  onVideoDragOver(event: DragEvent): void {

    event.preventDefault();

    if (!this.saving()) {
      this.videoDragging.set(true);
    }
  }

  onVideoDragLeave(event: DragEvent): void {

    event.preventDefault();

    this.videoDragging.set(false);
  }

  onVideoDrop(event: DragEvent): void {

    event.preventDefault();

    this.videoDragging.set(false);

    if (this.saving()) {
      return;
    }

    const files = event.dataTransfer?.files;

    if (!files || files.length === 0) {
      return;
    }

    if (files.length > 1) {

      this.videoError.set(
        'Možeš dodati samo jedan video.'
      );

      return;
    }

    this.selectVideo(files[0]);
  }

  private selectVideo(file: File): void {

    if (this.saving()) {
      return;
    }

    this.removeVideo();

    if (file.size === 0) {

      this.videoError.set(
        'Izabrani video je prazan.'
      );

      return;
    }

    if (file.type !== 'video/mp4') {

      this.videoError.set(
        'Dozvoljen je samo MP4 video format.'
      );

      return;
    }

    if (file.size > this.maxVideoSize) {

      this.videoError.set(
        'Video ne sme biti veći od 50 MB.'
      );

      return;
    }

    this.mediaForm.controls.videoUrl.reset('');

    this.videoMode.set('file');

    this.selectedVideo.set(file);

    this.videoPreviewUrl.set(
      URL.createObjectURL(file)
    );
  }

  removeVideo(): void {

    if (this.saving()) {
      return;
    }

    this.clearVideoPreview();

    this.selectedVideo.set(null);
    this.videoError.set('');
  }

  private clearVideoPreview(): void {

    const url = this.videoPreviewUrl();

    if (url) {
      URL.revokeObjectURL(url);
    }

    this.videoPreviewUrl.set(null);
  }

  isVideoUrlValid(): boolean {

    if (this.videoMode() !== 'link') {
      return true;
    }

    const value = this.mediaForm.controls.videoUrl.value.trim();

    if (!value) {
      return true;
    }

    if (!/^https?:\/\//i.test(value) || /\s/.test(value)) {
      return false;
    }

    try {

      const url = new URL(value);

      return (
        (url.protocol === 'https:' || url.protocol === 'http:') &&
        !!url.hostname &&
        !url.username &&
        !url.password
      );

    } catch {

      return false;
    }
  }

  mediaValid(): boolean {

    return (
      this.mediaForm.valid &&
      !this.additionalImagesError() &&
      !this.videoError() &&
      this.isVideoUrlValid()
    );
  }

  private optionalText(value: string): string | undefined {

    return value.trim() || undefined;
  }

  saveRecipe(): void {

    if (this.loading() || this.saving()) {
      return;
    }

    if (this.form.invalid || this.imageError()) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.ingredientLoading() || this.ingredientLoadError()) {
      this.error.set('Namirnice nisu uspešno učitane.');
      return;
    }

    if (!this.ingredientsValid()) {

      this.error.set(
        'Proveri unete količine namirnica.'
      );

      return;
    }

    if (!this.mediaValid()) {

      this.mediaForm.markAllAsTouched();

      this.error.set(
        'Proveri unete medije, poreklo i priču o receptu.'
      );

      return;
    }

    const values = this.form.getRawValue();

    const mediaValues = this.mediaForm.getRawValue();

    if (
      values.mealTypeId === null ||
      values.dishTypeId === null ||
      values.dietTypeId === null ||
      values.image === null
    ) {
      return;
    }

    const request: CreateRecipeRequest = {
      name: values.name.trim(),
      mealTypeId: values.mealTypeId,
      dishTypeId: values.dishTypeId,
      dietTypeId: values.dietTypeId,
      servings: values.servings,
      preparationTime: values.preparationTime,

      ingredients: this.selectedIngredients().map(item => ({
        ingredientId: item.ingredient.id,
        quantity: item.quantity
      })),

      originCountry: this.optionalText(
        mediaValues.originCountry
      ),

      originRegion: this.optionalText(
        mediaValues.originRegion
      ),

      originCity: this.optionalText(
        mediaValues.originCity
      ),

      story: this.optionalText(
        mediaValues.story
      ),

      videoUrl: this.videoMode() === 'link'
        ? this.optionalText(mediaValues.videoUrl)
        : undefined
    };

    const additionalImages = this.additionalImages()
      .map(image => image.file);

    const video = this.videoMode() === 'file'
      ? this.selectedVideo()
      : null;

    this.saving.set(true);
    this.error.set('');

    this.recipeService.createRecipe(
      request,
      values.image,
      additionalImages,
      video
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {

          this.saving.set(false);
          this.router.navigate(['/profile']);
        },
        error: (error: HttpErrorResponse) => {

          this.saving.set(false);

          if (error.status === 413) {

            this.error.set(
              'Veličina fajla ili ukupna veličina zahteva prelazi dozvoljeno ograničenje.'
            );

          } else if (
            typeof error.error === 'string' && error.error
          ) {

            this.error.set(error.error);

          } else if (
            error.error &&
            typeof error.error === 'object' &&
            error.status === 400
          ) {

            this.error.set(
              Object.values(error.error).join(' ')
            );

          } else {

            this.error.set(
              'Došlo je do greške pri čuvanju recepta.'
            );
          }
        }
      });
  }

  cancel(): void {

    if (!this.saving()) {
      this.router.navigate(['/profile']);
    }
  }
}
