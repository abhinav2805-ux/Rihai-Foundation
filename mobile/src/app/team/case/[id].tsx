import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { type ScrollViewInstance } from "react-native";

import { TeamAllotment } from "@/components/team/allotment";
import { CaseClose } from "@/components/team/case-close";
import { CaseDocuments, CaseUpdates } from "@/components/team/case-actions";
import { CaseFacts } from "@/components/team/case-facts";
import { CaseVisitLink } from "@/components/team/case-visit-link";
import { CaseReview } from "@/components/team/case-review";
import { CaseCourtSave, CaseNoteSave, CaseSummarySave } from "@/components/team/case-saves";
import { CaseStatusSave } from "@/components/team/case-status";
import { ListState } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { errorText, useT } from "@/i18n";
import { getTeamCase } from "@/services/team";
import type { Attachment } from "@/types";
import type { TeamCaseDetail } from "@/types/team";

export default function TeamCaseDetail() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<TeamCaseDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [summary, setSummary] = useState("");
  const [courtName, setCourtName] = useState("");
  const [courtCaseNo, setCourtCaseNo] = useState("");
  const [cnr, setCnr] = useState("");
  const [pickedStatus, setPickedStatus] = useState("");
  const [files, setFiles] = useState<Attachment[]>([]);
  const edited = useRef({ note: false, summary: false, courtName: false, courtCaseNo: false, cnr: false });
  const scrollRef = useRef<ScrollViewInstance>(null);
  const summaryY = useRef(0);
  const [focusSummary, setFocusSummary] = useState(false);

  const apply = useCallback((next: TeamCaseDetail) => {
    setData(next);
    if (!edited.current.note) setNote(next.caseInfo.teamNote ?? "");
    if (!edited.current.summary) setSummary(next.caseInfo.traineeSummary ?? "");
    if (!edited.current.courtName) setCourtName(next.caseInfo.courtName ?? "");
    if (!edited.current.courtCaseNo) setCourtCaseNo(next.caseInfo.courtCaseNo ?? "");
    if (!edited.current.cnr) setCnr(next.caseInfo.cnrNumber ?? "");
  }, []);

  const reload = useCallback(() => {
    if (!id) return;
    getTeamCase(id)
      .then(apply)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [apply, id]);

  useEffect(() => {
    setLoading(true);
    setData(null);
    reload();
  }, [reload]);

  const info = data?.caseInfo;

  function mark<K extends keyof typeof edited.current>(key: K, set: (value: string) => void) {
    return (value: string) => {
      edited.current[key] = true;
      set(value);
    };
  }

  function saved(keys: (keyof typeof edited.current)[]) {
    for (const key of keys) edited.current[key] = false;
    reload();
  }

  return (
    <Screen header={<BackHeader />} wide scrollRef={scrollRef}>
      <ListState isLoading={loading && !data} error={error && !data ? errorText(t, error) : null} onRetry={reload}>
        {info && data ? (
          <>
            <CaseFacts info={info} />
            <CaseVisitLink caseId={info.id} />
            <CaseCourtSave
              id={info.id}
              courtName={courtName}
              courtCaseNo={courtCaseNo}
              cnr={cnr}
              onCourtName={mark("courtName", setCourtName)}
              onCourtCaseNo={mark("courtCaseNo", setCourtCaseNo)}
              onCnr={mark("cnr", setCnr)}
              onSaved={() => saved(["courtName", "courtCaseNo", "cnr"])}
            />
            <CaseDocuments data={data} files={files} onFiles={setFiles} onSaved={reload} />
            <CaseUpdates data={data} onSaved={reload} />
            <CaseNoteSave id={info.id} note={note} onNote={mark("note", setNote)} onSaved={() => saved(["note"])} />
            <TeamAllotment
              data={data}
              onSaved={reload}
              onNeedSummary={() => {
                scrollRef.current?.scrollTo({ y: Math.max(0, summaryY.current - 12), animated: true });
                setFocusSummary(true);
              }}
            />
            <CaseSummarySave
              id={info.id}
              summary={summary}
              onSummary={mark("summary", setSummary)}
              onSaved={() => saved(["summary"])}
              focus={focusSummary}
              onLayoutY={(y) => {
                summaryY.current = y;
              }}
            />
            <CaseStatusSave
              id={info.id}
              current={info.status}
              picked={pickedStatus}
              onPicked={setPickedStatus}
              onSaved={() => {
                setPickedStatus("");
                reload();
              }}
            />
            <CaseClose data={data} onSaved={reload} />
            <CaseReview data={data} onSaved={reload} />
          </>
        ) : null}
      </ListState>
    </Screen>
  );
}
