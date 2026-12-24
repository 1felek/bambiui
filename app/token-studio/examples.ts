"use client";
import type { ComponentType } from "react";
import * as accordionExamples from "./examples/accordion";
import * as alertExamples from "./examples/alert";
import * as alertDialogExamples from "./examples/alert-dialog";
import * as autocompleteExamples from "./examples/autocomplete";
import * as avatarExamples from "./examples/avatar";
import * as badgeExamples from "./examples/badge";
import * as breadcrumbExamples from "./examples/breadcrumb";
import * as buttonExamples from "./examples/button";
import * as buttonGroupExamples from "./examples/button-group";
import * as cardExamples from "./examples/card";
import * as checkboxExamples from "./examples/checkbox";
import * as checkboxGroupExamples from "./examples/checkbox-group";
import * as collapsibleExamples from "./examples/collapsible";
import * as comboboxExamples from "./examples/combobox";
import * as contextMenuExamples from "./examples/context-menu";
import * as dialogExamples from "./examples/dialog";
import * as drawerExamples from "./examples/drawer";
import * as emptyExamples from "./examples/empty";
import * as fieldExamples from "./examples/field";
import * as fieldsetExamples from "./examples/fieldset";
import * as formExamples from "./examples/form";
import * as inputExamples from "./examples/input";
import * as inputGroupExamples from "./examples/input-group";
import * as itemExamples from "./examples/item";
import * as kbdExamples from "./examples/kbd";
import * as menuExamples from "./examples/menu";
import * as menubarExamples from "./examples/menubar";
import * as meterExamples from "./examples/meter";
import * as nativeSelectExamples from "./examples/native-select";
import * as navigationMenuExamples from "./examples/navigation-menu";
import * as numberFieldExamples from "./examples/number-field";
import * as otpFieldExamples from "./examples/otp-field";
import * as paginationExamples from "./examples/pagination";
import * as popoverExamples from "./examples/popover";
import * as previewCardExamples from "./examples/preview-card";
import * as progressExamples from "./examples/progress";
import * as radioGroupExamples from "./examples/radio-group";
import * as scrollAreaExamples from "./examples/scroll-area";
import * as selectExamples from "./examples/select";
import * as separatorExamples from "./examples/separator";
import * as skeletonExamples from "./examples/skeleton";
import * as sliderExamples from "./examples/slider";
import * as spinnerExamples from "./examples/spinner";
import * as switchExamples from "./examples/switch";
import * as tableExamples from "./examples/table";
import * as tabsExamples from "./examples/tabs";
import * as textareaExamples from "./examples/textarea";
import * as toastExamples from "./examples/toast";
import * as toggleExamples from "./examples/toggle";
import * as toggleGroupExamples from "./examples/toggle-group";
import * as toolbarExamples from "./examples/toolbar";
import * as tooltipExamples from "./examples/tooltip";

/** Every example module by component id. A new family needs its file, a line here and an entry in catalog.ts. */
export const examples: Record<string, Record<string, ComponentType>> = {
  "accordion": accordionExamples,
  "alert": alertExamples,
  "alert-dialog": alertDialogExamples,
  "autocomplete": autocompleteExamples,
  "avatar": avatarExamples,
  "badge": badgeExamples,
  "breadcrumb": breadcrumbExamples,
  "button": buttonExamples,
  "button-group": buttonGroupExamples,
  "card": cardExamples,
  "checkbox": checkboxExamples,
  "checkbox-group": checkboxGroupExamples,
  "collapsible": collapsibleExamples,
  "combobox": comboboxExamples,
  "context-menu": contextMenuExamples,
  "dialog": dialogExamples,
  "drawer": drawerExamples,
  "empty": emptyExamples,
  "field": fieldExamples,
  "fieldset": fieldsetExamples,
  "form": formExamples,
  "input": inputExamples,
  "input-group": inputGroupExamples,
  "item": itemExamples,
  "kbd": kbdExamples,
  "menu": menuExamples,
  "menubar": menubarExamples,
  "meter": meterExamples,
  "native-select": nativeSelectExamples,
  "navigation-menu": navigationMenuExamples,
  "number-field": numberFieldExamples,
  "otp-field": otpFieldExamples,
  "pagination": paginationExamples,
  "popover": popoverExamples,
  "preview-card": previewCardExamples,
  "progress": progressExamples,
  "radio-group": radioGroupExamples,
  "scroll-area": scrollAreaExamples,
  "select": selectExamples,
  "separator": separatorExamples,
  "skeleton": skeletonExamples,
  "slider": sliderExamples,
  "spinner": spinnerExamples,
  "switch": switchExamples,
  "table": tableExamples,
  "tabs": tabsExamples,
  "textarea": textareaExamples,
  "toast": toastExamples,
  "toggle": toggleExamples,
  "toggle-group": toggleGroupExamples,
  "toolbar": toolbarExamples,
  "tooltip": tooltipExamples,
};
