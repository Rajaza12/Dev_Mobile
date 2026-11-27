import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/state/AuthProvider";
import type { UserRole } from "../../auth/types";
import { Button } from "../../../shared/components/Button";
import { Card } from "../../../shared/components/Card";
import { EmptyState } from "../../../shared/components/EmptyState";
import { TextField } from "../../../shared/components/TextField";
import { listStudents, type StudentSummary } from "../api/studentsApi";
import { useAppTheme } from "../../../../styles/theme";

const editorRoles: UserRole[] = ["SUPER_ADMIN", "DIRECTOR", "ADMINISTRATOR"];

export function StudentsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useAppTheme();
  const { session, activeMembership } = useAuth();
  const canEdit = Boolean(
    activeMembership && editorRoles.includes(activeMembership.role),
  );
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestVersion = useRef(0);
  const loadingMore = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadPage = useCallback(
    async (requestedPage: number, append: boolean, query: string) => {
      if (append && loadingMore.current) {
        return;
      }
      const currentRequest = ++requestVersion.current;
      if (append) {
        loadingMore.current = true;
      }
      if (!session || !activeMembership) {
        setErrorMessage(t("authSessionExpired"));
        setIsLoading(false);
        loadingMore.current = false;
        return;
      }

      if (requestedPage === 1 && !append) {
        setIsLoading(true);
        setIsLoadingMore(false);
      } else if (append) {
        setIsLoadingMore(true);
      }
      setErrorMessage(null);

      try {
        const result = await listStudents(session, activeMembership, {
          page: requestedPage,
          search: query,
        });
        if (currentRequest !== requestVersion.current) {
          return;
        }
        setStudents((current) =>
          append ? [...current, ...result.data] : result.data,
        );
        setPage(result.pagination.page);
        setTotalPages(result.pagination.totalPages);
      } catch (error) {
        if (currentRequest !== requestVersion.current) {
          return;
        }
        setErrorMessage(
          error instanceof Error ? error.message : t("authUnexpectedError"),
        );
        if (!append) {
          setStudents([]);
        }
      } finally {
        if (currentRequest === requestVersion.current) {
          setIsLoading(false);
          setIsRefreshing(false);
          setIsLoadingMore(false);
        }
        if (append) {
          loadingMore.current = false;
        }
      }
    },
    [activeMembership, session, t],
  );

  useFocusEffect(
    useCallback(() => {
      void loadPage(1, false, debouncedSearch);
      return () => {
        requestVersion.current += 1;
      };
    }, [debouncedSearch, loadPage]),
  );

  const refresh = () => {
    setIsRefreshing(true);
    void loadPage(1, false, debouncedSearch);
  };

  const loadMore = () => {
    if (!isLoading && !isLoadingMore && page < totalPages) {
      void loadPage(page + 1, true, debouncedSearch);
    }
  };

  const openStudent = (student?: StudentSummary) => {
    if (!canEdit) {
      return;
    }
    router.push(
      student
        ? { pathname: "/student-form", params: { id: student.id } }
        : "/student-form",
    );
  };

  const renderStudent = ({ item }: { item: StudentSummary }) => (
    <Pressable
      accessibilityRole={canEdit ? "button" : undefined}
      accessibilityLabel={`${item.firstName} ${item.lastName}, ${item.studentNumber}`}
      disabled={!canEdit}
      onPress={() => openStudent(item)}
    >
      <Card style={styles.studentCard}>
        <View style={styles.studentHeader}>
          <View style={styles.avatar}>
            <Text style={[styles.avatarText, { color: theme.colors.primary }]}>
              {item.firstName.slice(0, 1)}
              {item.lastName.slice(0, 1)}
            </Text>
          </View>
          <View style={styles.studentDetails}>
            <Text style={[styles.studentName, { color: theme.colors.text }]}>
              {item.firstName} {item.lastName}
            </Text>
            <Text style={[styles.studentMeta, { color: theme.colors.muted }]}>
              {item.studentNumber}
              {item.className ? ` · ${item.className}` : ""}
            </Text>
            {item.levelName ? (
              <Text style={[styles.studentMeta, { color: theme.colors.muted }]}>
                {item.levelName}
              </Text>
            ) : null}
          </View>
          {canEdit ? (
            <Text style={[styles.chevron, { color: theme.colors.primary }]}>
              ›
            </Text>
          ) : null}
        </View>
      </Card>
    </Pressable>
  );

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.heading}>
        <View style={styles.headingCopy}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {t("studentsTitle")}
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.muted }]}>
            {activeMembership?.schoolName ?? ""}
          </Text>
        </View>
        {canEdit ? (
          <Button
            label={t("newStudent")}
            onPress={() => openStudent()}
            accessibilityHint={t("studentsCreateHint")}
          />
        ) : null}
      </View>

      <TextField
        label={t("studentsSearch")}
        value={search}
        onChangeText={setSearch}
        placeholder={t("studentsSearchPlaceholder")}
        autoCapitalize="none"
        returnKeyType="search"
      />

      {errorMessage ? (
        <View style={styles.errorArea}>
          <Text
            accessibilityRole="alert"
            style={[styles.error, { color: theme.colors.danger }]}
          >
            {errorMessage}
          </Text>
          <Button
            label={t("retry")}
            onPress={() => void loadPage(1, false, debouncedSearch)}
            variant="outline"
          />
        </View>
      ) : null}

      {isLoading && students.length === 0 ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.muted }]}>
            {t("studentsLoading")}
          </Text>
        </View>
      ) : !errorMessage && students.length === 0 ? (
        <EmptyState
          title={t(debouncedSearch ? "studentsNoResults" : "studentsEmpty")}
          description={t("studentsEmptyDescription")}
          actionLabel={canEdit ? t("newStudent") : undefined}
          onAction={canEdit ? () => openStudent() : undefined}
        />
      ) : (
        <FlatList
          data={students}
          keyExtractor={(item) => item.id}
          renderItem={renderStudent}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          keyboardShouldPersistTaps="handled"
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={refresh}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          }
          ListFooterComponent={
            isLoadingMore ? (
              <ActivityIndicator
                style={styles.footer}
                color={theme.colors.primary}
              />
            ) : undefined
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  headingCopy: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
  },
  subtitle: {
    fontSize: 13,
  },
  listContent: {
    paddingBottom: 24,
  },
  studentCard: {
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  studentHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: "#e9efff",
  },
  avatarText: {
    fontSize: 14,
    fontWeight: "800",
  },
  studentDetails: {
    flex: 1,
    gap: 3,
  },
  studentName: {
    fontSize: 15,
    fontWeight: "700",
  },
  studentMeta: {
    fontSize: 12,
  },
  chevron: {
    fontSize: 25,
    fontWeight: "500",
  },
  separator: {
    height: 10,
  },
  errorArea: {
    alignItems: "center",
    gap: 10,
  },
  error: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
  },
  footer: {
    padding: 16,
  },
});
