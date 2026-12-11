<?php

namespace App\Http\Controllers;

use App\Models\Paciente;
use App\Models\EsquemaVacinal;
use App\Models\Aplicacao;
use Carbon\Carbon;
use Illuminate\Http\Request;

class PlanejamentoVacinalController extends Controller
{
    public function gerarRecomendacoes($pacienteId)
    {
        $paciente = Paciente::findOrFail($pacienteId);
        $dataNascimento = Carbon::parse($paciente->data_nascimento);

        $esquemas = EsquemaVacinal::with('vacina')
            ->orderBy('vacina_id')
            ->orderBy('numero_dose')
            ->get();

        $aplicacoes = Aplicacao::with('estoque.vacina')
            ->where('paciente_id', $pacienteId)
            ->get()
            ->filter(fn($app) => $app->estoque !== null);

        $dosesTomadasPorVacina = $aplicacoes
            ->groupBy(fn($app) => $app->estoque->vacina_id)
            ->map->count();

        $ultimaAplicacaoPorVacina = $aplicacoes
            ->groupBy(fn($app) => $app->estoque->vacina_id)
            ->map(fn($grupo) => $grupo->sortByDesc('data_aplicacao')->first());

        $planejamento = [];
        $hoje = Carbon::today();

        foreach ($esquemas as $esquema) {
            $vacinaId   = $esquema->vacina_id;
            $doseNumero = (int) $esquema->numero_dose;

            $jaCumprida = isset($dosesTomadasPorVacina[$vacinaId])
                && $doseNumero <= $dosesTomadasPorVacina[$vacinaId];

            if ($jaCumprida) {
                continue;
            }

            if ($esquema->intervalo_minimo && isset($ultimaAplicacaoPorVacina[$vacinaId])) {
                $dataPrevista = Carbon::parse($ultimaAplicacaoPorVacina[$vacinaId]->data_aplicacao)
                    ->addDays($esquema->intervalo_minimo);
            } else {
                $dataPrevista = $dataNascimento->copy()->addMonths($esquema->idade_recomendada_meses);
            }

            $status = $dataPrevista->isPast() ? 'Atrasada' : 'Pendente';

            // ✅ CORREÇÃO (obs 2b): a coluna "Idade Recomendada" exibe a idade do
            // paciente NA DATA PREVISTA (data_prevista - nascimento), e não a
            // idade teórica do esquema. Em reforços, a data é recalculada a partir
            // da última aplicação + intervalo, então a idade teórica (ex.: 18 anos)
            // não conversava com a data mostrada (ex.: 31/08/2026) e a linha
            // parecia contraditória. Derivando da data, as duas colunas sempre
            // contam a mesma história.
            $idadeIntervalo   = $dataNascimento->diff($dataPrevista);
            $idadeMesesNaData = ($idadeIntervalo->y * 12) + $idadeIntervalo->m;

            $planejamento[] = [
                'vacina_nome'       => $esquema->vacina->nome,
                'dose'              => $esquema->numero_dose . 'ª Dose',
                'data_prevista_raw' => $dataPrevista->format('Y-m-d'),
                'data_prevista'     => $dataPrevista->format('d/m/Y'),
                'idade_recomendada' => $this->formatarIdade($idadeMesesNaData),
                'status'            => $status
            ];
        }

        return response()->json($planejamento);
    }

    private function formatarIdade($meses)
    {
        // ✅ CORREÇÃO (obs 2a): plural correto de "mês"/"ano" (antes saía "1 meses").
        if ($meses == 0) return 'Ao nascer';
        if ($meses < 12) return $meses . ($meses == 1 ? ' mês' : ' meses');

        $anos  = intdiv($meses, 12);
        $resto = $meses % 12;

        $txtAnos = $anos . ($anos == 1 ? ' ano' : ' anos');
        if ($resto == 0) return $txtAnos;

        $txtResto = $resto . ($resto == 1 ? ' mês' : ' meses');
        return $txtAnos . ' e ' . $txtResto;
    }
}