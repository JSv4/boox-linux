// GNOME Shell loads stylesheet.css while this is enabled; nothing else is needed.
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

export default class EinkExtension extends Extension {
    enable() {}
    disable() {}
}
