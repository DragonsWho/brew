import { type DlgVariables, type WordDialog, type ImgDialog, type SnackBarVariables, type ViewerSetting } from '../types';

export const dlgVariables = $state<DlgVariables>({
    currentDialog: 'none',
});
export const wordDialog = $state<WordDialog>({
    currentDialog: 'none',
});
export const imgDialog = $state<ImgDialog>({
    currentDialog: 'none',
});
export const snackbarVariables = $state<SnackBarVariables>({
    labelText: '',
    timeoutMs: 4000,
    isOpen: false
});
export const viewerSettings = $state<ViewerSetting>({
    allowDeselect: false,
    isSingleFile: false
});
