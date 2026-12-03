import { CopyButton } from "@mantine/core";
import { useCallback } from "react";
import type { ReactNode } from "react";
import { CopyActionIcon } from "@/ui/CopyActionIcon";

export interface ClipBoardCopyButtonProps {
	value: string;
}

const toggleIcon = (payload: {
	copied: boolean;
	copy: () => void;
}): ReactNode => {
	const { copied, copy } = payload;
	return <CopyActionIcon copied={copied} onClick={copy} />;
};

export const ClipBoardCopyButton = (props: ClipBoardCopyButtonProps) => {
	const { value } = props;
	const memoToggleIcon = useCallback(toggleIcon, []);
	return <CopyButton value={value} timeout={2000}>{memoToggleIcon}</CopyButton>;
};
ClipBoardCopyButton.displayName = "@/ui/ClipBoardCopyButton";
