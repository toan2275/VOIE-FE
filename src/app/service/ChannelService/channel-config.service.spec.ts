import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BaseURL } from '../../../environments/BaseURL';
import { ChannelConfigService } from './channel-config.service';

describe('ChannelConfigService', () => {
  let service: ChannelConfigService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(ChannelConfigService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should call GET /channels and PATCH /channels/:id/webhook', () => {
    service.getAllChannels().subscribe();
    const getReq = httpMock.expectOne(`${BaseURL.API_URL}channels`);
    expect(getReq.request.method).toBe('GET');
    getReq.flush({ success: true, message: 'OK', data: [] });

    service.toggleWebhook('ch-1', true).subscribe();
    const patchReq = httpMock.expectOne(
      (r) => r.url === `${BaseURL.API_URL}channels/ch-1/webhook` && r.params.get('enabled') === 'true'
    );
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({ success: true, message: 'OK', data: { id: 'ch-1', webhook_enabled: true } });
  });

  it('should call GET /webhooks/facebook challenge endpoint as plain text', () => {
    service.verifyWebhookChallenge('voie_verify', 'TEST_CHALLENGE').subscribe((res) => {
      expect(res).toBe('TEST_CHALLENGE');
    });

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${BaseURL.API_URL}webhooks/facebook` &&
        r.params.get('hub.mode') === 'subscribe' &&
        r.params.get('hub.verify_token') === 'voie_verify' &&
        r.params.get('hub.challenge') === 'TEST_CHALLENGE'
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('text');
    req.flush('TEST_CHALLENGE');
  });

  it('should call POST /channels/:id/sync, POST /channels/:id/verify and DELETE /channels/:id', () => {
    service.syncChannel('ch-1').subscribe();

    const req = httpMock.expectOne(`${BaseURL.API_URL}channels/ch-1/sync`);
    expect(req.request.method).toBe('POST');
    req.flush({
      success: true,
      message: 'Synced',
      data: { channel_id: 'ch-1', synced_posts: 1, synced_comments: 2, skipped_comments: 0 }
    });

    service.verifyChannel('ch-1').subscribe();
    const verifyReq = httpMock.expectOne(`${BaseURL.API_URL}channels/ch-1/verify`);
    expect(verifyReq.request.method).toBe('POST');
    verifyReq.flush({ success: true, message: 'Verified', data: { id: 'ch-1', status: 'CONNECTED' } });

    service.deleteChannel('ch-1').subscribe();
    const delReq = httpMock.expectOne(`${BaseURL.API_URL}channels/ch-1`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({ success: true, message: 'Deleted', data: null });
  });
});
