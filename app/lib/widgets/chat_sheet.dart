import 'package:flutter/material.dart';

import '../brand.dart';
import '../chat.dart';
import '../controllers/chat_controller.dart';
import '../controllers/vessel_data_controller.dart';
import '../theme.dart';
import 'vessel_widgets.dart';

/// 앱 어디서나 같은 챗봇 대화를 쓰도록 맨 위(VesselApp)에서 넣어 주는 통로.
/// 대화(ChatController)와 배 이름(근거 이름표 · "지금 보는 배")을 위해 배 목록도 함께 들고 있습니다.
class ChatScope extends InheritedWidget {
  const ChatScope({super.key, required this.chat, required this.data, required super.child});
  final ChatController chat;
  final VesselDataController data;

  static ChatScope? maybeOf(BuildContext context) => context.dependOnInheritedWidgetOfExactType<ChatScope>();

  @override
  bool updateShouldNotify(ChatScope oldWidget) => chat != oldWidget.chat || data != oldWidget.data;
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
          builder: (_) => ChatSheet(chat: scope.chat, data: scope.data),
        );
      },
      child: const Icon(Icons.chat_bubble_outline),
    );
  }
}

/// 아래에서 올라오는 대화창: 첫인사 · 추천 질문 · 대화(근거 이름표 + 답) · 입력칸.
class ChatSheet extends StatefulWidget {
  const ChatSheet({super.key, required this.chat, required this.data});
  final ChatController chat;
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
    return FractionallySizedBox(
      heightFactor: 0.88,
      child: Padding(
        // 키보드가 올라오면 입력칸이 가리지 않게
        padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
        child: ListenableBuilder(
          listenable: Listenable.merge([widget.chat, widget.data]),
          builder: (context, _) {
            final chat = widget.chat;
            String? nameOf(String slug) {
              for (final v in widget.data.vessels) {
                if (v.slug == slug) return v.name;
              }
              return null;
            }

            final picked = chat.vesselSlug == null ? null : nameOf(chat.vesselSlug!);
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
                        if (chat.lines.isNotEmpty)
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
                            child: Text('배 자료를 찾아보고 답을 만드는 중이에요...', style: TextStyle(fontSize: 13, color: AppColors.muted)),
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
                        style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.primaryDark),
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
                          child: Text(VesselBrand.chatCaution, style: TextStyle(fontSize: 11, color: AppColors.muted)),
                        ),
                      ],
                    ),
                  ),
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
                for (final t in line.tools) Tag(toolLabel(t, nameOf), color: AppColors.secondary, background: AppColors.secondarySoft),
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
