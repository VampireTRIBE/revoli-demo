export interface TblRead {
  client: string;
  section: 'Media' | 'Creative' | 'Consumer' | 'Competition';
  period: string;
  order: number;
  bullet: string;
  linkedCard: string;
  author: string;
  dateWritten: string;
  signed?: boolean;
  note?: string;
  sourceRow?: number;
  competitorScope?: string;
  captureDate?: string;
  channel?: string;
  sourceFile: string;
  sourceSheet: 'Reads' | 'Highlights';
}

export interface TblReadsResponse {
  client: string;
  section: TblRead['section'];
  period: string;
  reads: Pick<TblRead, 'order' | 'bullet' | 'linkedCard'>[];
  sectionReads: Pick<TblRead, 'order' | 'bullet' | 'linkedCard' | 'competitorScope' | 'captureDate' | 'channel'>[];
  pending: boolean;
  sourceFile?: string;
}
