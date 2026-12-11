<?php

namespace App\Http\Controllers;

use App\Notifications\AlertaSistema;
use Illuminate\Http\Request;

class NotificacaoController extends Controller
{
    // TODAS as notificações de SISTEMA (para a página)
    // ✅ FILTRO: só o canal visual (AlertaSistema). Impede que notificações de
    // e-mail, se gravarem no banco, dupliquem a linha na Central.
    public function index()
    {
        $notificacoes = auth()->user()->notifications()
            ->where('type', AlertaSistema::class)
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($notificacao) {
                return [
                    'id'         => $notificacao->id,
                    'tipo'       => $notificacao->data['tipo'] ?? 'desconhecido',
                    'mensagem'   => $notificacao->data['mensagem'] ?? 'Sem mensagem',
                    'lida'       => !is_null($notificacao->read_at),
                    'created_at' => $notificacao->created_at,
                ];
            });

        return response()->json($notificacoes);
    }

    // Apenas NÃO LIDAS de sistema (para o dropdown)
    public function naoLidas()
    {
        $notificacoes = auth()->user()->unreadNotifications()
            ->where('type', AlertaSistema::class)
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($notificacao) {
                return [
                    'id'         => $notificacao->id,
                    'tipo'       => $notificacao->data['tipo'] ?? 'desconhecido',
                    'mensagem'   => $notificacao->data['mensagem'] ?? 'Sem mensagem',
                    'created_at' => $notificacao->created_at,
                ];
            });

        return response()->json($notificacoes);
    }

    // Marcar como lida
    public function marcarComoLida($id)
    {
        $notificacao = auth()->user()->notifications()->findOrFail($id);
        $notificacao->markAsRead();

        return response()->json(['ok' => true]);
    }

    // Marcar TODAS como lidas
    public function marcarTodasComoLida()
    {
        auth()->user()->unreadNotifications()->markAsRead();

        return response()->json(['ok' => true]);
    }

    // Excluir uma notificação
    public function destroy($id)
    {
        $notificacao = auth()->user()->notifications()->findOrFail($id);
        $notificacao->delete();

        return response()->json(['ok' => true]);
    }

    // Excluir TODAS as notificações de sistema
    public function destroyAll()
    {
        auth()->user()->notifications()
            ->where('type', AlertaSistema::class)
            ->delete();

        return response()->json(['ok' => true]);
    }
}