import 'dart:convert';
import 'dart:io';

import 'package:serverpod/serverpod.dart';

const _maxBody = 7 * 1024 * 1024;
const _maxPerHour = 60; // shared by all visitors, protects your API credit

const _prompt =
    "You are reading a photo of a real doctor's handwritten prescription (India). "
    'The handwriting is cursive and often abbreviated. Read every medicine line you can make out. '
    'Reply with ONLY a JSON array (no prose, no markdown fences), one object per medicine line, shaped exactly like: '
    '[{"name":"best-guess brand/salt name","dose":"e.g. 1BD or 650mg, as written","duration":"e.g. 5 days, as written","uncertain":true|false}] '
    'Set "uncertain": true for any line you are unsure about, but still give your best guess. '
    "Ignore letterhead, patient details, dates and signatures. "
    'If you cannot find any prescription lines, reply with [].';

/// Dart version of the old Vercel function api/read-prescription.js.
class ReadPrescriptionRoute extends Route {
  ReadPrescriptionRoute() : super(methods: {Method.post});

  var _windowStart = DateTime.now();
  var _count = 0;

  Response _json(int status, Object data) => Response(
    status,
    body: Body.fromString(jsonEncode(data), mimeType: MimeType.json),
  );

  @override
  Future<Result> handleCall(Session session, Request request) async {
    final key = session.serverpod.getPassword('anthropicApiKey');
    if (key == null) return _json(501, {'error': 'server_not_configured'});

    if (DateTime.now().difference(_windowStart).inHours >= 1) {
      _windowStart = DateTime.now();
      _count = 0;
    }
    if (++_count > _maxPerHour) return _json(429, {'error': 'rate_limited'});

    final client = HttpClient();
    try {
      final input = jsonDecode(await request.readAsString(maxLength: _maxBody));
      final image = input['imageBase64'];
      if (image is! String || image.isEmpty) {
        return _json(400, {'error': 'missing_image'});
      }
      var type = input['mediaType'];
      if (!['image/png', 'image/jpeg', 'image/webp'].contains(type)) {
        type = 'image/png';
      }

      final upstream = await client.postUrl(
        Uri.parse('https://api.anthropic.com/v1/messages'),
      );
      upstream.headers
        ..set('content-type', 'application/json')
        ..set('x-api-key', key)
        ..set('anthropic-version', '2023-06-01');
      upstream.add(
        utf8.encode(
          jsonEncode({
            'model': 'claude-sonnet-5',
            'max_tokens': 1024,
            'messages': [
              {
                'role': 'user',
                'content': [
                  {
                    'type': 'image',
                    'source': {
                      'type': 'base64',
                      'media_type': type,
                      'data': image,
                    },
                  },
                  {'type': 'text', 'text': _prompt},
                ],
              },
            ],
          }),
        ),
      );
      final reply = await upstream.close();
      final text = await reply.transform(utf8.decoder).join();
      if (reply.statusCode != 200) {
        return _json(502, {'error': 'upstream_error'});
      }
      return _json(200, jsonDecode(text));
    } catch (_) {
      return _json(502, {'error': 'request_failed'});
    } finally {
      client.close();
    }
  }
}
