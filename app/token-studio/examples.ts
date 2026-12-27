"use client";
import type { ComponentType } from "react";
import * as accordionExamples from "./components/examples/accordion";
import * as alertExamples from "./components/examples/alert";
import * as alertDialogExamples from "./components/examples/alert-dialog";
import * as autocompleteExamples from "./components/examples/autocomplete";
import * as avatarExamples from "./components/examples/avatar";
import * as badgeExamples from "./components/examples/badge";
import * as breadcrumbExamples from "./components/examples/breadcrumb";
import * as buttonExamples from "./components/examples/button";
import * as buttonGroupExamples from "./components/examples/button-group";
import * as cardExamples from "./components/examples/card";
import * as checkboxExamples from "./components/examples/checkbox";
import * as checkboxGroupExamples from "./components/examples/checkbox-group";
import * as collapsibleExamples from "./components/examples/collapsible";
import * as comboboxExamples from "./components/examples/combobox";
import * as contextMenuExamples from "./components/examples/context-menu";
import * as dialogExamples from "./components/examples/dialog";
import * as drawerExamples from "./components/examples/drawer";
import * as emptyExamples from "./components/examples/empty";
import * as fieldExamples from "./components/examples/field";
import * as fieldsetExamples from "./components/examples/fieldset";
import * as formExamples from "./components/examples/form";
import * as inputExamples from "./components/examples/input";
import * as inputGroupExamples from "./components/examples/input-group";
import * as itemExamples from "./components/examples/item";
import * as kbdExamples from "./components/examples/kbd";
import * as menuExamples from "./components/examples/menu";
import * as menubarExamples from "./components/examples/menubar";
import * as meterExamples from "./components/examples/meter";
import * as nativeSelectExamples from "./components/examples/native-select";
import * as navigationMenuExamples from "./components/examples/navigation-menu";
import * as numberFieldExamples from "./components/examples/number-field";
import * as otpFieldExamples from "./components/examples/otp-field";
import * as paginationExamples from "./components/examples/pagination";
import * as popoverExamples from "./components/examples/popover";
import * as previewCardExamples from "./components/examples/preview-card";
import * as progressExamples from "./components/examples/progress";
import * as radioGroupExamples from "./components/examples/radio-group";
import * as scrollAreaExamples from "./components/examples/scroll-area";
import * as selectExamples from "./components/examples/select";
import * as separatorExamples from "./components/examples/separator";
import * as skeletonExamples from "./components/examples/skeleton";
import * as sliderExamples from "./components/examples/slider";
import * as spinnerExamples from "./components/examples/spinner";
import * as switchExamples from "./components/examples/switch";
import * as tableExamples from "./components/examples/table";
import * as tabsExamples from "./components/examples/tabs";
import * as textareaExamples from "./components/examples/textarea";
import * as toastExamples from "./components/examples/toast";
import * as toggleExamples from "./components/examples/toggle";
import * as toggleGroupExamples from "./components/examples/toggle-group";
import * as toolbarExamples from "./components/examples/toolbar";
import * as tooltipExamples from "./components/examples/tooltip";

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
