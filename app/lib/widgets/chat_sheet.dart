import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../brand.dart';
import '../chat.dart';
import '../config.dart';
import '../controllers/chat_controller.dart';
import '../controllers/consent_controller.dart';
import '../controllers/vessel_data_controller.dart';
import '../privacy.dart';
import '../theme.dart';
import 'vessel_widgets.dart';

/// 앱 어디서나 같은 챗봇 대화를 쓰도록 맨 위(VesselApp)에서 넣어 주는 통로.
/// 대화(ChatController)와 배 이름(근거 이름표 · "지금 보는 배")을 위해 배 목록도 함께 들고 있습니다.
class ChatScope extends InheritedWidget {
  const ChatScope({super.key, required this.chat, required this.consent, required this.data, required super.child});
  final ChatController chat;
  final ConsentController consent;
  final VesselDataController data;

  static ChatScope? maybeOf(BuildContext context) => context.dependOnInheritedWidgetOfExactType<ChatScope>();

  @override
  bool updateShouldNotify(ChatScope oldWidget) =>
      chat != oldWidget.chat || consent != oldWidget.consent || data != oldWidget.data;
}

/// 오른쪽 아래 동그라미 챗봇 버튼(웹 ChatWidget 과 같은 역할). 누르면 아래에서 대화창이 올라옵니다.
/// [vesselSlug] 를 주면(배 상세 화면) 그 배를 "이 배" 로 알아듣습니다.
class ChatFab extends StatelessWidget {
  const ChatFab({super.key, this.vesselSlug});
  final String? vesselSlug;

  @override
  Widget build(BuildContext context) {
    final scope = ChatScope.maybeOf(context);
    if (scope == null) return const SizedBox.shrink(); // 통로가 없으면(일부 테스트) 버튼도 없음
    return FloatingActionButton(
      tooltip: VesselBrand.chatButton,
      backgroundColor: AppColors.secondary,
      foregroundColor: AppColors.surface,
      shape: const CircleBorder(),
      onPressed: () {
        scope.chat.pickVessel(vesselSlug);
        showModalBottomSheet<void>(
          context: context,
          isScrollControlled: true,
          useSafeArea: true,
          backgroundColor: AppColors.sand,
          builder: (_) => ChatSheet(chat: scope.chat, consent: scope.consent, data: scope.data),
        );
      },
      child: const Icon(Icons.chat_bubble_outline),
    );
  }
}

/// 아래에서 올라오는 대화창: 첫인사 · 추천 질문 · 대화(근거 이름표 + 답) · 입력칸.
class ChatSheet extends StatefulWidget {
  const ChatSheet({super.key, required this.chat, required this.consent, required this.data});
  final ChatController chat;
  final ConsentController consent;
  final VesselDataController data;

  @override
  State<ChatSheet> createState() => _ChatSheetState();
}

class _ChatSheetState extends State<ChatSheet> {
  final _input = TextEditingController();
  final _scroll = ScrollController();
  int _seen = -1;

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
        _scroll.animateTo(
          _scroll.position.maxScrollExtent,
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeOut,
        );
      }
    });
  }

  void _openPolicy() => launchUrl(Uri.parse(privacyUrl(Config.webUrl)), mode: LaunchMode.externalApplication);

  /// ⓘ: 동의한 때 · 처리방침 전문 · 동의 철회
  Future<void> _showPrivacy() async {
    final at = widget.consent.agreedAt?.toLocal();
    final withdraw = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('개인정보 · 챗봇 동의'),
        content: Text(
          at == null
              ? '동의 기록이 없어요.'
              : '${at.year}. ${at.month}. ${at.day}. 에 동의했어요.\n동의를 거두면 대화가 지워지고, 다시 동의해야 챗봇을 쓸 수 있어요.',
        ),
        actions: [
          TextButton(onPressed: _openPolicy, child: const Text('처리방침 전문')),
          TextButton(onPressed: () => Navigator.of(ctx).pop(true), child: const Text('동의 철회')),
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('닫기')),
        ],
      ),
    );
    if (withdraw == true) {
      widget.chat.reset();
      await widget.consent.withdraw();
    }
  }

  Future<void> _submit(String text) async {
    _input.clear();
    final ok = await widget.chat.send(text);
    if (!ok && mounted) _input.text = text; // 실패하면 질문을 입력칸에 되돌려 다시 보낼 수 있게
  }

  @override
  Widget build(BuildContext context) {
    return FractionallySizedBox(
      heightFactor: 0.88,
      child: Padding(
        // 키보드가 올라오면 입력칸이 가리지 않게
        padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
        child: ListenableBuilder(
          listenable: Listenable.merge([widget.chat, widget.consent, widget.data]),
          builder: (context, _) {
            final chat = widget.chat;
            String? nameOf(String slug) {
              for (final v in widget.data.vessels) {
                if (v.slug == slug) return v.name;
              }
              return null;
            }

            final picked = chat.vesselSlug == null ? null : nameOf(chat.vesselSlug!);
            // 처음 쓰는 사람은 개인정보 동의부터(동의 전에는 질문 칸 · 추천 질문을 그리지 않아 아무것도 보내지 않음)
            final agreed = widget.consent.agreed;
            // 아래쪽 제스처 막대에 안내 글이 겹치지 않게(키보드가 열리면 0)
            return SafeArea(
              top: false,
              child: Column(
                children: [
                  // 머리: 제목 · 지금 보는 배 · 대화 지우기 · 닫기
                  Container(
                    color: AppColors.night,
                    padding: const EdgeInsets.fromLTRB(16, 10, 4, 10),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                VesselBrand.chatTitle,
                                style: TextStyle(color: AppColors.surface, fontSize: 16, fontWeight: FontWeight.w700),
                              ),
                              Text(
                                picked != null ? '지금 보는 배 · $picked' : '배 5척 · 개념 도면',
                                style: const TextStyle(color: AppColors.seaDeep, fontSize: 12),
                              ),
                            ],
                          ),
                        ),
                        if (agreed)
                          IconButton(
                            tooltip: '개인정보 · 동의 철회',
                            onPressed: _showPrivacy,
                            icon: const Icon(Icons.info_outline, color: AppColors.surface),
                          ),
                        if (agreed && chat.lines.isNotEmpty)
                          IconButton(
                            tooltip: '대화 지우기',
                            onPressed: chat.reset,
                            icon: const Icon(Icons.restart_alt, color: AppColors.surface),
                          ),
                        IconButton(
                          tooltip: '챗봇 닫기',
                          onPressed: () => Navigator.of(context).pop(),
                          icon: const Icon(Icons.close, color: AppColors.surface),
                        ),
                      ],
                    ),
                  ),
                  if (!widget.consent.loaded)
                    const Expanded(child: Center(child: CircularProgressIndicator()))
                  else if (!agreed)
                    Expanded(
                      child: ConsentView(
                        onAgree: () {
                          chat.reset(); // 동의를 거뒀다가 다시 하면 예전 대화는 지우고 새로 시작
                          widget.consent.agree();
                        },
                        onDecline: () => Navigator.of(context).pop(),
                        onOpenPolicy: _openPolicy,
                      ),
                    )
                  else ...[
                    Expanded(
                      child: ListView(
                        controller: _scroll,
                        padding: const EdgeInsets.all(16),
                        children: [
                          _botBox(const Text(VesselBrand.chatGreeting, style: TextStyle(fontSize: 14, height: 1.5))),
                          if (chat.lines.isEmpty) ...[
                            const SizedBox(height: 10),
                            Wrap(
                              spacing: 6,
                              runSpacing: 6,
                              children: [
                                for (final q in chatSuggestions(vesselName: picked))
                                  ActionChip(label: Text(q), onPressed: chat.sending ? null : () => _submit(q)),
                              ],
                            ),
                          ],
                          for (final line in chat.lines) _bubble(line, nameOf),
                          if (chat.sending)
                            const Padding(
                              padding: EdgeInsets.only(top: 10),
                              child: Text(
                                '배 자료를 찾아보고 답을 만드는 중이에요...',
                                style: TextStyle(fontSize: 13, color: AppColors.muted),
                              ),
                            ),
                        ],
                      ),
                    ),
                    if (chat.error != null)
                      Container(
                        width: double.infinity,
                        color: AppColors.primarySoft,
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                        child: Text(
                          chat.error!,
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                            color: AppColors.primaryDark,
                          ),
                        ),
                      ),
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
                                    hintText: picked != null ? '이 배에 대해 물어보세요' : '예: GA 도면이 뭐야?',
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
                            ],
                          ),
                          const Padding(
                            padding: EdgeInsets.symmetric(vertical: 4),
                            child: Text(
                              VesselBrand.chatCaution,
                              style: TextStyle(fontSize: 11, color: AppColors.muted),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _botBox(Widget child) => Container(
    width: double.infinity,
    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
    decoration: BoxDecoration(
      color: AppColors.surface,
      border: Border.all(color: AppColors.line),
      borderRadius: BorderRadius.circular(AppRadius.card),
    ),
    child: child,
  );

  /// 대화 한 줄. 사람은 오른쪽 짙은 칸, 챗봇은 왼쪽 + 위에 근거(부른 도구) 이름표.
  Widget _bubble(ChatLine line, String? Function(String) nameOf) {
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
      padding: const EdgeInsets.only(top: 12, right: 24),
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
          _botBox(Text(plainText(line.text), style: const TextStyle(fontSize: 15, height: 1.5))),
        ],
      ),
    );
  }
}

/// 챗봇을 처음 열 때의 개인정보 수집 · 이용(국외 이전 포함) 동의 창. 웹 ConsentGate 와 같은 내용.
/// [필수] 체크를 해야 '동의하고 시작'이 눌리고, 동의하지 않으면 챗봇만 닫힙니다(나머지 기능은 그대로).
class ConsentView extends StatefulWidget {
  const ConsentView({super.key, required this.onAgree, required this.onDecline, required this.onOpenPolicy});
  final VoidCallback onAgree;
  final VoidCallback onDecline;
  final VoidCallback onOpenPolicy;

  @override
  State<ConsentView> createState() => _ConsentViewState();
}

class _ConsentViewState extends State<ConsentView> {
  bool _checked = false;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Row(
          children: [
            Icon(Icons.verified_user_outlined, size: 18, color: AppColors.secondary),
            SizedBox(width: 6),
            Text('개인정보 수집 · 이용 동의', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
          ],
        ),
        const SizedBox(height: 4),
        const Text(
          '챗봇은 질문을 AI(Google Gemini)로 보내 답을 만들어요. 쓰기 전에 아래 내용에 동의해 주세요.',
          style: TextStyle(fontSize: 13, height: 1.5, color: AppColors.muted),
        ),
        const SizedBox(height: 12),
        Container(
          decoration: BoxDecoration(
            color: AppColors.surface,
            border: Border.all(color: AppColors.line),
            borderRadius: BorderRadius.circular(AppRadius.card),
          ),
          child: Column(
            children: [
              for (final (i, item) in consentItems.indexed)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  decoration: BoxDecoration(
                    border: i == 0 ? null : const Border(top: BorderSide(color: AppColors.line)),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      SizedBox(
                        width: 80,
                        child: Text(
                          item.label,
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.secondary),
                        ),
                      ),
                      Expanded(child: Text(item.value, style: const TextStyle(fontSize: 13, height: 1.5))),
                    ],
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          consentWarning,
          style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.primaryDark),
        ),
        const SizedBox(height: 8),
        CheckboxListTile(
          value: _checked,
          onChanged: (v) => setState(() => _checked = v ?? false),
          controlAffinity: ListTileControlAffinity.leading,
          contentPadding: EdgeInsets.zero,
          title: const Text(
            '[필수] 위 개인정보 수집 · 이용과 국외 이전(Google, 미국)에 동의합니다.',
            style: TextStyle(fontSize: 13, height: 1.4),
          ),
        ),
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton.icon(
            onPressed: widget.onOpenPolicy,
            icon: const Icon(Icons.open_in_new, size: 16),
            label: const Text('처리방침 전문 보기'),
          ),
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(
              child: OutlinedButton(onPressed: widget.onDecline, child: const Text('동의하지 않음')),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: FilledButton(onPressed: _checked ? widget.onAgree : null, child: const Text('동의하고 시작')),
            ),
          ],
        ),
      ],
    );
  }
}
