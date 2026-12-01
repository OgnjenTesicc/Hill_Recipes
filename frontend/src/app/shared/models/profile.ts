export interface Profile{
    id: number;
    username: string;
    profileImageUrl: string | null;
    region: string | null;
    biography: string | null;
    publishedRecipeCount: number;
}