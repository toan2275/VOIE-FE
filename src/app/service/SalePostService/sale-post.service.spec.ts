import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { BaseURL } from '../../../environments/BaseURL';
import { SalePostService } from './sale-post.service';

describe('SalePostService', () => {
  let service: SalePostService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(SalePostService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch filtered posts with status and platform query params', () => {
    service.getPosts('PUBLISHED', 'FACEBOOK', 0, 10).subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${BaseURL.API_URL}posts` &&
        r.params.get('status') === 'PUBLISHED' &&
        r.params.get('platform') === 'FACEBOOK' &&
        r.params.get('page') === '0' &&
        r.params.get('size') === '10'
    );
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, message: 'OK', data: { content: [] } });
  });

  it('should call POST /posts/:id/comments to create customer comment', () => {
    service
      .createComment('post-1', {
        author_name: 'Lan Anh',
        comment_text: 'Lấy 1 đen size L 0912345678',
        use_llm: true
      })
      .subscribe();

    const req = httpMock.expectOne(`${BaseURL.API_URL}posts/post-1/comments`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body.author_name).toBe('Lan Anh');
    req.flush({ success: true, message: 'Created', data: { id: 'cmt-1' } });
  });

  it('should call POST approve-reply and regenerate-reply endpoints', () => {
    service.approveReply('post-1', 'cmt-1', { reply_text: 'Dạ cảm ơn chị ạ!' }).subscribe();
    const approveReq = httpMock.expectOne(`${BaseURL.API_URL}posts/post-1/comments/cmt-1/approve-reply`);
    expect(approveReq.request.method).toBe('POST');
    expect(approveReq.request.body.reply_text).toBe('Dạ cảm ơn chị ạ!');
    approveReq.flush({ success: true, message: 'OK', data: { id: 'cmt-1', reply_status: 'REPLIED' } });

    service.regenerateReply('post-1', 'cmt-1', { use_llm: false }).subscribe();
    const regenReq = httpMock.expectOne(`${BaseURL.API_URL}posts/post-1/comments/cmt-1/regenerate-reply`);
    expect(regenReq.request.method).toBe('POST');
    expect(regenReq.request.body.use_llm).toBeFalse();
    regenReq.flush({ success: true, message: 'OK', data: { id: 'cmt-1' } });
  });

  it('should call GET /posts/:id/public-comments for public customer storefront', () => {
    service.getPublicComments('post-1', 0, 20).subscribe();

    const req = httpMock.expectOne(
      (r) =>
        r.url === `${BaseURL.API_URL}posts/post-1/public-comments` &&
        r.params.get('page') === '0' &&
        r.params.get('size') === '20'
    );
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, message: 'OK', data: { content: [] } });
  });

  it('should support queue filter, channel-status, draft-order and escalate-inbox endpoints', () => {
    service.getPosts('', '', 0, 12, 'PENDING').subscribe();
    const qReq = httpMock.expectOne(
      (r) => r.url === `${BaseURL.API_URL}posts` && r.params.get('queue') === 'PENDING'
    );
    expect(qReq.request.method).toBe('GET');
    qReq.flush({ success: true, message: 'OK', data: { content: [] } });

    service.getChannelStatusSummary().subscribe();
    const csReq = httpMock.expectOne(`${BaseURL.API_URL}posts/channel-status`);
    expect(csReq.request.method).toBe('GET');
    csReq.flush({ success: true, message: 'OK', data: { facebook_connected: false } });

    service.createDraftOrderFromComment('post-1', 'cmt-1').subscribe();
    const doReq = httpMock.expectOne(`${BaseURL.API_URL}posts/post-1/comments/cmt-1/draft-order`);
    expect(doReq.request.method).toBe('POST');
    doReq.flush({ success: true, message: 'OK', data: { id: 'cmt-1', draft_order_code: 'ORD-1' } });

    service.escalateCommentToInbox('post-1', 'cmt-1').subscribe();
    const escReq = httpMock.expectOne(`${BaseURL.API_URL}posts/post-1/comments/cmt-1/escalate-inbox`);
    expect(escReq.request.method).toBe('POST');
    escReq.flush({ success: true, message: 'OK', data: { id: 'conv-1' } });
  });

  it('should call DELETE /posts/:id and POST /posts/sync-facebook', () => {
    service.deletePost('post-1').subscribe();
    const delReq = httpMock.expectOne(`${BaseURL.API_URL}posts/post-1`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({ success: true, message: 'Deleted', data: null });

    service.syncFromFacebook().subscribe();
    const syncReq = httpMock.expectOne(`${BaseURL.API_URL}posts/sync-facebook`);
    expect(syncReq.request.method).toBe('POST');
    syncReq.flush({ success: true, message: 'Synced', data: { synced_posts: 2, synced_comments: 3 } });
  });

  it('should support public /shop customer Inbox endpoints from comment and direct post', () => {
    service.openCommentShopInbox('post-1', 'cmt-1').subscribe();
    const openCmtReq = httpMock.expectOne(`${BaseURL.API_URL}posts/post-1/comments/cmt-1/shop-inbox`);
    expect(openCmtReq.request.method).toBe('POST');
    openCmtReq.flush({ success: true, message: 'OK', data: { conversation_id: 'conv-1', messages: [] } });

    service
      .sendCommentShopInboxMessage('post-1', 'cmt-1', { author_name: 'Thu Trang', message_text: '0912345678 size L' })
      .subscribe();
    const sendCmtReq = httpMock.expectOne(`${BaseURL.API_URL}posts/post-1/comments/cmt-1/shop-inbox/messages`);
    expect(sendCmtReq.request.method).toBe('POST');
    expect(sendCmtReq.request.body.message_text).toBe('0912345678 size L');
    sendCmtReq.flush({ success: true, message: 'OK', data: { conversation_id: 'conv-1', messages: [] } });

    service.openDirectShopInbox('post-1', { customer_name: 'Thu Trang' }).subscribe();
    const directReq = httpMock.expectOne(`${BaseURL.API_URL}posts/post-1/shop-inbox`);
    expect(directReq.request.method).toBe('POST');
    directReq.flush({
      success: true,
      message: 'OK',
      data: { conversation_id: 'conv-2', thread_token: 'tok-123', messages: [] }
    });
  });
});
