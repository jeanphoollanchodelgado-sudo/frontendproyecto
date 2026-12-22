import { HttpContext } from '@angular/common/http';
import { RequestBuilder } from './request-builder';

describe('RequestBuilder', () => {
  it('serializes path values for simple, label, and matrix styles', () => {
    const simple = new RequestBuilder('/api', '/products/{id}', 'get');
    simple.path('id', 'shoe 1');
    expect(simple.build().url).toBe('/api/products/shoe%201');

    const label = new RequestBuilder('/api', '/products/{id}', 'get');
    label.path('id', 'shoe', { style: 'label', explode: true });
    expect(label.build().url).toBe('/api/products/.shoe');

    const matrix = new RequestBuilder('/api', '/products/{id}', 'get');
    matrix.path('id', ['one', 'two'], { style: 'matrix', explode: true });
    expect(matrix.build().url).toBe('/api/products/;id=one;id=two');
  });

  it('serializes query scalars, arrays, and objects according to style', () => {
    const builder = new RequestBuilder('/api', '/products', 'get');
    builder.query('search', 'shoe + boot');
    builder.query('tag', ['new', 'sale'], { explode: true });
    builder.query('sizes', [36, 38], { explode: false });
    builder.query('filter', { color: 'black', size: null }, { explode: true });
    builder.query('deep', { name: 'Shoe', active: true }, { style: 'deepObject' });

    const request = builder.build();

    expect(request.params.get('search')).toBe('shoe + boot');
    expect(request.params.getAll('tag')).toEqual(['new', 'sale']);
    expect(request.params.get('sizes')).toBe('36,38');
    expect(request.params.get('color')).toBe('black');
    expect(request.params.get('size')).toBeNull();
    expect(request.params.get('deep[name]')).toBe('Shoe');
    expect(request.params.get('deep[active]')).toBe('true');
  });

  it('encodes query keys and values without losing plus signs', () => {
    const builder = new RequestBuilder('/api', '/products', 'get');
    builder.query('a b', 'x+y');

    const request = builder.build();

    expect(request.urlWithParams).toContain('a%20b=x%2By');
    expect(request.params.get('a b')).toBe('x+y');
  });

  it('appends scalar and array headers while omitting null values', () => {
    const builder = new RequestBuilder('/api', '/products', 'get');
    builder.header('X-Tag', ['one', 'two']);
    builder.header('X-Empty', null);

    const headers = builder.build().headers;

    expect(headers.getAll('X-Tag')).toEqual(['one', 'two']);
    expect(headers.has('X-Empty')).toBe(false);
  });

  it('encodes url-form data and skips null fields', () => {
    const builder = new RequestBuilder('/api', '/login', 'post');
    builder.body({
      username: 'jane doe',
      role: ['client', 'admin'],
      ignored: null
    }, 'application/x-www-form-urlencoded');

    const request = builder.build();

    expect(request.body).toBe('username=jane%20doe&role=client&role=admin');
    expect(request.headers.get('Content-Type')).toBe('application/x-www-form-urlencoded');
  });

  it('builds multipart data with arrays, blobs, objects, and null fields', async () => {
    const builder = new RequestBuilder('/api', '/upload', 'post');
    const file = new Blob(['image'], { type: 'image/png' });
    builder.body({
      files: [file, null],
      metadata: { name: 'shoe' },
      label: 'main',
      ignored: null
    }, 'multipart/form-data');

    const request = builder.build();
    const body = request.body as FormData;

    expect(body.get('files')).toBeInstanceOf(Blob);
    expect(await (body.get('files') as Blob).text()).toBe('image');
    expect(body.get('metadata')).toBeInstanceOf(Blob);
    expect(await (body.get('metadata') as Blob).text()).toBe('{"name":"shoe"}');
    expect(body.get('label')).toBe('main');
    expect(body.has('ignored')).toBe(false);
    expect(request.headers.has('Content-Type')).toBe(false);
  });

  it('uses blob content type and applies request build options', () => {
    const builder = new RequestBuilder('/api', '/upload', 'post');
    const context = new HttpContext();
    builder.body(new Blob(['data'], { type: 'application/custom' }));
    builder.header('X-Token', 'token');

    const request = builder.build({
      accept: 'application/pdf',
      responseType: 'arraybuffer',
      reportProgress: true,
      context
    });

    expect(request.method).toBe('POST');
    expect(request.headers.get('Accept')).toBe('application/pdf');
    expect(request.headers.get('Content-Type')).toBe('application/custom');
    expect(request.headers.get('X-Token')).toBe('token');
    expect(request.responseType).toBe('arraybuffer');
    expect(request.reportProgress).toBe(true);
    expect(request.context).toBe(context);
  });
});
