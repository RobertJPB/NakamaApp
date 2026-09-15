import { Request, Response } from 'express';
import { MerchandisingScraperService } from '../../application/services/merchandising/MerchandisingScraperService';

export class MerchandisingController {
  private merchandisingService: MerchandisingScraperService;

  constructor() {
    this.merchandisingService = new MerchandisingScraperService();
  }

  search = async (req: Request, res: Response): Promise<void> => {
    try {
      const q = req.query.q as string;
      const limit = parseInt(req.query.limit as string) || 8;
      const img = req.query.img as string;

      if (!q) {
        res.status(400).json({ error: 'Query parameter "q" is required' });
        return;
      }

      const results = await this.merchandisingService.searchMerchandising(q, limit, img);
      
      res.status(200).json({ data: results });
    } catch (error) {
      console.error('[MerchandisingController] Search error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}
