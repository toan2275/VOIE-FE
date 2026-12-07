import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BaseURL } from '../../../environments/BaseURL';
import { CatalogService } from './catalog.service';

describe('CatalogService', () => {
  let service: CatalogService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(CatalogService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should call GET /catalog/products with camelCase query params matching VOIE-BE', () => {
    service.searchProducts('CAT-AT', 'polo', 1, 12).subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${BaseURL.API_URL}catalog/products` &&
        r.params.get('categoryCode') === 'CAT-AT' &&
        r.params.get('keyword') === 'polo' &&
        r.params.get('page') === '1' &&
        r.params.get('size') === '12'
    );
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, message: 'OK', data: { content: [] } });
  });

  it('should call PUT /catalog/products/:sku when updating product', () => {
    service
      .updateProductBySku('SKU-001', {
        sku: 'SKU-001',
        name: 'Áo thun',
        category_id: 'CAT-AT',
        aliases: ['ao thun', 't-shirt']
      })
      .subscribe();

    const req = httpMock.expectOne(`${BaseURL.API_URL}catalog/products/SKU-001`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.category_id).toBe('CAT-AT');
    req.flush({ success: true, message: 'Updated', data: {} });
  });
});
