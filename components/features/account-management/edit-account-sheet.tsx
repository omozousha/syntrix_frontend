"use client";

import { Button } from "@/components/ui/button";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AccountPasswordField } from "./account-password-field";
import { useTranslate } from "@/lib/use-locale";

export type EditAccountFormState = {
  full_name: string;
  role_name: string;
  default_region_id: string;
  is_active: "true" | "false";
  new_password: string;
  confirm_password: string;
};

export function EditAccountSheet({
  open,
  saving,
  form,
  roleOptions,
  regionOptions,
  roleDisabled,
  showPassword,
  showConfirmPassword,
  onOpenChange,
  onFormChange,
  onShowPasswordChange,
  onShowConfirmPasswordChange,
  onSubmit,
}: {
  open: boolean;
  saving: boolean;
  form: EditAccountFormState;
  roleOptions: ComboboxOption[];
  regionOptions: ComboboxOption[];
  roleDisabled: boolean;
  showPassword: boolean;
  showConfirmPassword: boolean;
  onOpenChange: (open: boolean) => void;
  onFormChange: (form: EditAccountFormState) => void;
  onShowPasswordChange: (visible: boolean) => void;
  onShowConfirmPasswordChange: (visible: boolean) => void;
  onSubmit: () => void;
}) {
  const { t } = useTranslate();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{t("editAccount.title")}</SheetTitle>
          <SheetDescription>{t("editAccount.description")}</SheetDescription>
        </SheetHeader>

        <div className="space-y-4 p-4">
          <div className="space-y-1.5">
            <Label htmlFor="user_full_name" className="text-xs font-medium text-muted-foreground">{t("accountForm.fullName")}</Label>
            <Input
              id="user_full_name"
              value={form.full_name}
              onChange={(event) => onFormChange({ ...form, full_name: event.target.value })}
              placeholder={t("createAccount.fullNamePlaceholder")}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Role</Label>
            <Combobox
              value={form.role_name}
              onValueChange={(value) => onFormChange({ ...form, role_name: value })}
              options={roleOptions}
              placeholder={t("createAccount.selectRole")}
              searchPlaceholder={t("createAccount.searchRole")}
              disabled={roleDisabled}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Default Region</Label>
            <Combobox
              value={form.default_region_id}
              onValueChange={(value) => onFormChange({ ...form, default_region_id: value })}
              options={regionOptions}
              placeholder={t("createAccount.selectRegion")}
              searchPlaceholder={t("createAccount.searchRegion")}
            />
            <p className="text-xs text-muted-foreground">
              {t("createAccount.regionHelp")}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">{t("editAccount.statusLabel")}</Label>
            <Combobox
              value={form.is_active}
              onValueChange={(value) => onFormChange({ ...form, is_active: value as EditAccountFormState["is_active"] })}
              options={[
                { value: "true", label: t("accountTable.active") },
                { value: "false", label: t("accountTable.inactive") },
              ]}
              placeholder={t("editAccount.selectStatus")}
              searchPlaceholder={t("editAccount.searchStatus")}
            />
          </div>

          <AccountPasswordField
            id="new_password"
            label={t("editAccount.newPassword")}
            value={form.new_password}
            visible={showPassword}
            onVisibleChange={onShowPasswordChange}
            onChange={(value) => onFormChange({ ...form, new_password: value })}
            placeholder={t("editAccount.newPasswordPlaceholder")}
          />

          <AccountPasswordField
            id="confirm_password"
            label={t("accountForm.confirmPassword")}
            value={form.confirm_password}
            visible={showConfirmPassword}
            onVisibleChange={onShowConfirmPasswordChange}
            onChange={(value) => onFormChange({ ...form, confirm_password: value })}
            placeholder={t("editAccount.confirmPasswordPlaceholder")}
          />

          <p className="text-xs text-muted-foreground">
            {t("editAccount.passwordNote")}
          </p>
        </div>

        <SheetFooter className="gap-2 sm:space-x-0">
          <Button
            variant="outline"
            className="rounded-full transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
            onClick={() => onOpenChange(false)}
          >
            {t("accountForm.cancel")}
          </Button>
          <Button
            className="rounded-full transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
            onClick={onSubmit}
            disabled={saving}
          >
            {saving ? t("editAccount.saving") : t("editAccount.submit")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
