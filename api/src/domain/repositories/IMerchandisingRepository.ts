export interface IMerchandisingRepository {
  buscar(q: string, categoria: string, anime: string, skip: number, take: number): Promise<any[]>;
  contar(q: string, categoria: string, anime: string): Promise<number>;
  findByUrl(url: string): Promise<any | null>;
  create(data: any): Promise<any>;
  update(id: string, data: any): Promise<any>;
  delete(id: string): Promise<void>;
  findPorAnime(animeTitulo: string, categoria?: string, limit?: number): Promise<any[]>;
  findTendencias(): Promise<{ figuras: any[], mangas: any[], ropa: any[] }>;
}
