import 'package:flutter/material.dart';

import '../brand.dart';
import '../chat.dart';
import '../controllers/chat_controller.dart';
import '../controllers/vessel_data_controller.dart';
import '../theme.dart';
import '../widgets/state_views.dart';
import '../widgets/vessel_widgets.dart';

/// 점검 LAB 탭: 배 설계 상담 챗봇. (웹 /lab 과 같은 내용)
/// 화면 → ChatController → ApiClient.postChat → 서버 POST /chat 가 Gemini 를 부름(앱은 Gemini 를 직접 부르지 않음).
class LabScreen extends StatefulWidget {
  const LabScreen({super.key, required this.chat, required this.data});
  final ChatController chat;
  final VesselDataController data; // 배 고르기 칩 · 근거 이름표의 배 이름

  @override
  State<LabScreen> createState() => _LabScreenState();
}

class _LabScreenState extends State<LabScreen> {
  final _input = TextEditingController();
  final _scroll = ScrollController();
  int _seen = 0;

  @override
  void initState() {
    super.initState();
    widget.chat.addListener(_followBottom);
  }

  @override
  void dispose() {
    widget.chat.removeListener(_followBottom);
    _input.dispose();
    _scroll.dispose();
    super.dispose();
  }

  /// 새 말이 오면 대화를 맨 아래로
  void _followBottom() {
    final n = widget.chat.lines.length + (widget.chat.sending ? 1 : 0);
    if (n == _seen) return;
    _seen = n;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) {
        _scroll.animateTo(_scroll.position.maxScrollExtent, duration: const Duration(milliseconds: 250), curve: Curves.easeOut);
      }
    });
  }

  Future<void> _submit(String text) async {
    _input.clear();
    final ok = await widget.chat.send(text);
    if (!ok && mounted) _input.text = text; // 실패하면 질문을 입력칸에 되돌려 다시 보낼 수 있게
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: ListenableBuilder(
        listenable: Listenable.merge([widget.chat, widget.data]),
        builder: (context, _) {
          final chat = widget.chat;
          final vessels = widget.data.vessels;
          String? nameOf(String slug) {
            for (final v in vessels) {
              if (v.slug == slug) return v.name;
            }
            return null;
          }

          final picked = chat.vesselSlug == null ? null : nameOf(chat.vesselSlug!);
          return Column(
            children: [
              Expanded(
                child: ListView(
                  controller: _scroll,
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
                  children: [
                    CenteredBody(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            VesselBrand.labEyebrow,
                            style: TextStyle(fontSize: 12, letterSpacing: 2, color: AppColors.secondary, fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 8),
                          Text.rich(
                            TextSpan(
                              children: [
                                TextSpan(text: '${VesselBrand.labHeadline[0]}\n'),
                                TextSpan(text: VesselBrand.labHeadline[1], style: const TextStyle(color: AppColors.secondary)),
                              ],
                            ),
                            style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800, height: 1.25),
                          ),
                          const SizedBox(height: 8),
                          const Text(VesselBrand.labIntro, style: TextStyle(color: AppColors.muted, height: 1.5)),
                          const SizedBox(height: 14),
                          // 어느 배에 대해 물을지: 고르면 "이 배" 로 물을 수 있음
                          SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            child: Row(
                              children: [
                                _VesselChip(label: '배 5척 전체', selected: chat.vesselSlug == null, onTap: () => chat.pickVessel(null)),
                                for (final v in vessels)
                                  _VesselChip(label: v.name, selected: chat.vesselSlug == v.slug, onTap: () => chat.pickVessel(v.slug)),
                              ],
                            ),
                          ),
                          if (!widget.data.loading && !widget.data.fromServer) ...[
                            const SizedBox(height: 6),
                            DataSourceNote(fromServer: widget.data.fromServer, error: widget.data.error),
                          ],
                          const SizedBox(height: 16),
                          if (chat.lines.isEmpty) ...[
                            Text(
                              '${picked != null ? '$picked에 대해' : '배 다섯 척과 도면에 대해'} 물어보세요. 예를 들면,',
                              style: const TextStyle(fontSize: 14, color: AppColors.muted),
                            ),
                            const SizedBox(height: 8),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: [
                                for (final q in chatSuggestions(vesselName: picked))
                                  ActionChip(label: Text(q), onPressed: chat.sending ? null : () => _submit(q)),
                              ],
                            ),
                          ],
                          for (final line in chat.lines) _Bubble(line: line, nameOf: nameOf),
                          if (chat.sending)
                            const Padding(
                              padding: EdgeInsets.only(top: 8),
                              child: Text('배 자료를 찾아보고 답을 만드는 중이에요...', style: TextStyle(fontSize: 14, color: AppColors.muted)),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              if (chat.error != null)
                Container(
                  width: double.infinity,
                  color: AppColors.primarySoft,
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                  child: Text(chat.error!, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.primaryDark)),
                ),
              // 입력칸: 500자 제한(서버와 같은 약속)
              Container(
                decoration: const BoxDecoration(
                  color: AppColors.surface,
                  border: Border(top: BorderSide(color: AppColors.line)),
                ),
                padding: const EdgeInsets.fromLTRB(12, 8, 8, 4),
                child: Column(
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _input,
                            maxLength: chatMaxLen,
                            minLines: 1,
                            maxLines: 3,
                            textInputAction: TextInputAction.send,
                            onSubmitted: _submit,
                            decoration: InputDecoration(
                              hintText: picked != null ? '$picked에 대해 물어보세요' : '예: GA 도면이 뭐야?',
                              counterText: '',
                              isDense: true,
                            ),
                          ),
                        ),
                        IconButton.filled(
                          tooltip: '보내기',
                          onPressed: chat.sending ? null : () => _submit(_input.text),
                          icon: const Icon(Icons.arrow_upward),
                        ),
                        if (chat.lines.isNotEmpty)
                          IconButton(tooltip: '대화 지우기', onPressed: chat.reset, icon: const Icon(Icons.restart_alt)),
                      ],
                    ),
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 4),
                      child: Text(VesselBrand.labCaution, style: TextStyle(fontSize: 11, color: AppColors.muted)),
                    ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _VesselChip extends StatelessWidget {
  const _VesselChip({required this.label, required this.selected, required this.onTap});
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(label: Text(label), selected: selected, onSelected: (_) => onTap()),
    );
  }
}

/// 대화 한 줄. 사람은 오른쪽 짙은 칸, 챗봇은 왼쪽 + 위에 근거(부른 도구) 이름표.
class _Bubble extends StatelessWidget {
  const _Bubble({required this.line, required this.nameOf});
  final ChatLine line;
  final String? Function(String slug) nameOf;

  @override
  Widget build(BuildContext context) {
    if (line.isUser) {
      return Align(
        alignment: Alignment.centerRight,
        child: Container(
          margin: const EdgeInsets.only(top: 12, left: 48),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          decoration: BoxDecoration(color: AppColors.ink, borderRadius: BorderRadius.circular(AppRadius.card)),
          child: Text(line.text, style: const TextStyle(color: AppColors.surface, fontSize: 15)),
        ),
      );
    }
    return Padding(
      padding: const EdgeInsets.only(top: 12, right: 32),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (line.tools.isNotEmpty) ...[
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final t in line.tools)
                  Tag(toolLabel(t, nameOf), color: AppColors.secondary, background: AppColors.secondarySoft),
              ],
            ),
            const SizedBox(height: 6),
          ],
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              color: AppColors.surface,
              border: Border.all(color: AppColors.line),
              borderRadius: BorderRadius.circular(AppRadius.card),
            ),
            child: Text(plainText(line.text), style: const TextStyle(fontSize: 15, height: 1.5)),
          ),
        ],
      ),
    );
  }
}
