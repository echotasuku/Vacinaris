<?php

namespace App\Jobs;

use App\Models\Estoque;
use App\Models\User;
use App\Notifications\AlertaSistema;
use App\Notifications\AlertaSistemaEmail;
use App\Events\NovoAlerta;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class VerificarAlertasEstoqueJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function handle()
    {
        $usuarios = User::where('role', 'admin')->get();

        // =====================================================
        // 1) CONDIÇÕES VIGENTES DE HOJE
        // =====================================================

        // Estoque abaixo do mínimo
        $estoqueBaixo = Estoque::with('vacina')
            ->where('quantidade_estoque', '<', 10)
            ->get();

        // ✅ CAUSA 2 CORRIGIDA: janela com PISO e TETO.
        // whereDate >= hoje exclui o que JÁ venceu (antes entrava para sempre).
        // Assim, quando o lote vence, ele sai da condição e a reconciliação
        // lá embaixo aposenta o alerta velho.
        $validadeProxima = Estoque::with('vacina')
            ->whereDate('data_validade', '>=', now()->toDateString())
            ->whereDate('data_validade', '<=', now()->addDays(30)->toDateString())
            ->get();

        // =====================================================
        // 2) MONTA OS ALERTAS + A LISTA DE CHAVES VIGENTES
        //    chave = "tipo|recurso_id"  (identidade única do alerta)
        // =====================================================

        $vigentes = [];

        $alertsEstoque = [];
        foreach ($estoqueBaixo as $item) {
            $alerta = [
                'tipo'       => 'estoque_baixo',
                'mensagem'   => "Estoque baixo: {$item->vacina->nome} - Lote {$item->lote} - {$item->quantidade_estoque} unidades",
                'link'       => '/estoque',
                'recurso_id' => $item->id,
            ];
            $chave = 'estoque_baixo|' . $item->id;
            $alertsEstoque[] = ['alerta' => $alerta, 'chave' => $chave];
            $vigentes[] = $chave;
        }

        $alertsValidade = [];
        foreach ($validadeProxima as $item) {
            // ✅ CAUSA 3 CORRIGIDA: dias restantes com a hora zerada (sem off-by-one)
            $dias = (int) now()->startOfDay()->diffInDays($item->data_validade);

            // ✅ plural correto + caso "vence hoje"
            if ($dias === 0) {
                $texto = 'vence hoje';
            } elseif ($dias === 1) {
                $texto = 'vence em 1 dia';
            } else {
                $texto = "vence em {$dias} dias";
            }

            $alerta = [
                'tipo'       => 'validade_proxima',
                'mensagem'   => "Validade próxima: {$item->vacina->nome} - Lote {$item->lote} - {$texto}",
                'link'       => '/estoque',
                'recurso_id' => $item->id,
            ];
            $chave = 'validade_proxima|' . $item->id;
            $alertsValidade[] = ['alerta' => $alerta, 'chave' => $chave];
            $vigentes[] = $chave;
        }

        // Tipos que vivem na tabela de banco (para reconciliação/limpeza do painel)
        $tiposBanco = [AlertaSistema::class, AlertaSistemaEmail::class];

        // =====================================================
        // 3) POR USUÁRIO: RECONCILIA (apaga obsoleto) + DEDUPLICAAA (cria só o novo)
        // =====================================================

        foreach ($usuarios as $usuario) {

            // Busca as notificações de banco desses dois tipos deste usuário
            $notifs = $usuario->notifications()
                ->whereIn('type', $tiposBanco)
                ->get();

            // ✅ RECONCILIAÇÃO: apaga qualquer alerta cujo recurso SAIU da condição
            // (venceu, foi repostado acima do mínimo, etc.). É isso que limpa as 48
            // mortas de uma vez e impede que o painel acumule cadáveres.
            foreach ($notifs as $n) {
                $chave = ($n->data['tipo'] ?? '') . '|' . ($n->data['recurso_id'] ?? '');
                if (!in_array($chave, $vigentes, true)) {
                    $n->delete();
                }
            }

            // ✅ BANDEIRA DE JÁ-EXISTENTE: só a notificação de banco do AlertaSistema
            // conta como "esse alerta já nasceu". O e-mail acompanha essa bandeira,
            // então NUNCA reenvia e-mail de um alerta que já existe.
            $existentes = $notifs
                ->where('type', AlertaSistema::class)
                ->map(fn($n) => ($n->data['tipo'] ?? '') . '|' . ($n->data['recurso_id'] ?? ''))
                ->all();

            // Cria estoque baixo se ainda não existir
            foreach ($alertsEstoque as $a) {
                if (!in_array($a['chave'], $existentes, true)) {
                    $usuario->notify(new AlertaSistema($a['alerta']));
                    $usuario->notify(new AlertaSistemaEmail($a['alerta']));
                    $existentes[] = $a['chave'];
                }
            }

            // Cria validade próxima se ainda não existir
            foreach ($alertsValidade as $a) {
                if (!in_array($a['chave'], $existentes, true)) {
                    $usuario->notify(new AlertaSistema($a['alerta']));
                    $usuario->notify(new AlertaSistemaEmail($a['alerta']));
                    $existentes[] = $a['chave'];
                }
            }
        }

        // =====================================================
        // 4) BROADCAST EM TEMPO REAL (só os vigentes, sem duplicar)
        // =====================================================

        $todosAlertas = array_merge(
            array_column($alertsEstoque, 'alerta'),
            array_column($alertsValidade, 'alerta')
        );

        if (count($todosAlertas) > 0) {
            event(new NovoAlerta($todosAlertas, count($todosAlertas)));
        }
    }
}