import { SvelteMap } from 'svelte/reactivity';
import { type Category, type MenuVariables, type SaveSlot } from '$core/store/types';

export const textFonts = $state(['Times New Roman', 'Arial', 'Roboto', 'Courier New', 'Courier', 'Verdana', 'Georgia', 'Comic Sans MS', 'Candara', 'Arial Black', 'Impact', 'Helvetica', 'Calibri', 'Cambria', 'Trebuchet MS', 'Tahoma']);
export const categoryMap = new SvelteMap<string, Category>();
export const useAltMenu = $state({ value: false });
export const menuVariables = $state<MenuVariables>({
    anchor: null,
    isOpen: false,
    importType: '',
    importNum: 0,
    parent: null,
    copy: () => {},
    paste: () => {},
    clear: () => {},
    export: () => {}
})
export const autoSaveSlot = $state<SaveSlot>({
   stored: false,
   name: 'Auto Save',
   time: '',
   app: ''
});
export const pointCategories = $state<Category[]>([]);
export const groupCategories = $state<Category[]>([]);
export const rowDGCategories = $state<Category[]>([]);
export const choiceDGCategories = $state<Category[]>([]);
export const globalReqCategories = $state<Category[]>([]);
export const wordCategories = $state<Category[]>([]);
export const variableCategories = $state<Category[]>([]);
